"""Loopback learning workspace with private, revisioned snapshots."""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

from cropews.local_adviser import install_adviser_routes


class Credentials(BaseModel):
    username: str = Field(min_length=3, max_length=40)
    password: str = Field(min_length=12, max_length=128)


class Snapshot(BaseModel):
    revision: int = Field(ge=0)
    data: dict[str, Any]


def create_app(database: str | Path) -> FastAPI:
    path = Path(database)
    path.parent.mkdir(parents=True, exist_ok=True)
    app = FastAPI(title="Local learning workspace")

    @contextmanager
    def connect() -> Iterator[sqlite3.Connection]:
        db = sqlite3.connect(path)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        try:
            with db:
                yield db
        finally:
            db.close()

    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS users(
          id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL,
          salt TEXT NOT NULL, password TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions(
          token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS snapshots(
          user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          revision INTEGER NOT NULL, data TEXT);
        """)

    def password_hash(password: str, salt: str) -> str:
        return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 310000).hex()

    def user(request: Request) -> sqlite3.Row:
        token = request.headers.get("authorization", "").removeprefix("Bearer ")
        with connect() as db:
            found = db.execute(
                "SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id "
                "WHERE s.token=? AND s.expires>?",
                (hashlib.sha256(token.encode()).hexdigest(), time.time()),
            ).fetchone()
        if found is None:
            raise HTTPException(401, "Sign in to this local workspace")
        return found

    def session(db: sqlite3.Connection, account: sqlite3.Row) -> dict[str, str]:
        token = secrets.token_urlsafe(32)
        db.execute("DELETE FROM sessions WHERE expires<?", (time.time(),))
        db.execute(
            "INSERT INTO sessions VALUES(?,?,?)",
            (
                hashlib.sha256(token.encode()).hexdigest(),
                account["id"],
                time.time() + 86400,
            ),
        )
        return {"token": token, "id": account["id"], "username": account["username"]}

    @app.post("/workspace/register")
    def register(value: Credentials) -> dict[str, str]:
        name = value.username.strip().lower()
        if not re.fullmatch(r"[a-z0-9_-]{3,40}", name):
            raise HTTPException(422, "Use 3–40 letters, digits, underscores or hyphens")
        salt = secrets.token_hex(16)
        with connect() as db:
            try:
                db.execute(
                    "INSERT INTO users VALUES(?,?,?,?)",
                    (
                        str(uuid.uuid4()),
                        name,
                        salt,
                        password_hash(value.password, salt),
                    ),
                )
            except sqlite3.IntegrityError as exc:
                raise HTTPException(409, "Choose another local account name") from exc
            account = db.execute("SELECT * FROM users WHERE username=?", (name,)).fetchone()
            return session(db, account)

    @app.post("/workspace/login")
    def login(value: Credentials) -> dict[str, str]:
        with connect() as db:
            account = db.execute(
                "SELECT * FROM users WHERE username=?", (value.username.strip().lower(),)
            ).fetchone()
            salt = account["salt"] if account else "0" * 32
            candidate = password_hash(value.password, salt)
            if account is None or not hmac.compare_digest(candidate, account["password"]):
                raise HTTPException(401, "Account name or password is incorrect")
            return session(db, account)

    @app.post("/workspace/logout")
    def logout(request: Request) -> dict[str, bool]:
        user(request)
        token = request.headers.get("authorization", "").removeprefix("Bearer ")
        with connect() as db:
            db.execute(
                "DELETE FROM sessions WHERE token=?", (hashlib.sha256(token.encode()).hexdigest(),)
            )
        return {"ok": True}

    @app.get("/workspace/state")
    def state(request: Request) -> dict[str, Any]:
        account = user(request)
        with connect() as db:
            row = db.execute("SELECT * FROM snapshots WHERE user_id=?", (account["id"],)).fetchone()
        return {
            "revision": row["revision"] if row else 0,
            "data": json.loads(row["data"]) if row and row["data"] else None,
        }

    @app.put("/workspace/state")
    def save(request: Request, value: Snapshot) -> dict[str, int]:
        account = user(request)
        text = json.dumps(value.data, ensure_ascii=False)
        if len(text.encode()) > 5 * 1024 * 1024:
            raise HTTPException(413, "Snapshot exceeds 5 MiB")
        if (
            value.data.get("schema_version") != 1
            or not isinstance(value.data.get("saved_fields"), list)
            or not isinstance(value.data.get("observations"), list)
            or not isinstance(value.data.get("checks"), dict)
        ):
            raise HTTPException(422, "Unsupported local backup")
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute(
                "SELECT revision FROM snapshots WHERE user_id=?", (account["id"],)
            ).fetchone()
            revision = row["revision"] if row else 0
            if revision != value.revision:
                raise HTTPException(409, "Another client changed this snapshot; keep both versions")
            revision += 1
            db.execute(
                "INSERT INTO snapshots VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE "
                "SET revision=excluded.revision,data=excluded.data",
                (
                    account["id"],
                    revision,
                    text,
                ),
            )
        return {"revision": revision}

    @app.delete("/workspace/state")
    def delete_state(request: Request) -> dict[str, int]:
        account = user(request)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute(
                "SELECT revision FROM snapshots WHERE user_id=?", (account["id"],)
            ).fetchone()
            revision = (row["revision"] if row else 0) + 1
            db.execute(
                "INSERT INTO snapshots VALUES(?,?,NULL) ON CONFLICT(user_id) DO UPDATE "
                "SET revision=excluded.revision,data=NULL",
                (account["id"], revision),
            )
        return {"revision": revision}

    @app.delete("/workspace/account")
    def delete_account(request: Request) -> dict[str, bool]:
        account = user(request)
        with connect() as db:
            db.execute("DELETE FROM users WHERE id=?", (account["id"],))
        return {"ok": True}

    @app.middleware("http")
    async def private_responses(request: Request, call_next: Any) -> Any:
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response

    install_adviser_routes(app, connect, user)
    return app


app = create_app(os.environ.get("WORKSPACE_DB", "data/local-workspace/workspace.sqlite3"))
