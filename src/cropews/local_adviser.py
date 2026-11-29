"""Explicit field-level access and separate reviews for the local learning workspace."""

from __future__ import annotations

import hashlib
import json
import sqlite3
import uuid
from collections.abc import Callable
from contextlib import AbstractContextManager
from datetime import date
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

Connect = Callable[[], AbstractContextManager[sqlite3.Connection]]
Authenticate = Callable[[Request], sqlite3.Row]


class Invite(BaseModel):
    adviser: str = Field(min_length=3, max_length=40)
    field_id: str = Field(min_length=1, max_length=200)
    role: Literal["view", "edit"]


class Assignment(BaseModel):
    grant_id: str
    due_date: date
    note: str = Field(default="", max_length=280)


class TaskStatus(BaseModel):
    status: Literal["planned", "completed", "cancelled"]


class Finding(BaseModel):
    observer_type: Literal["farmer", "agronomist", "developer", "other"] = "other"
    observed_at: date
    symptom: Literal[
        "none_seen",
        "patchy_growth",
        "yellowing",
        "wilting",
        "standing_water",
        "bare_soil",
        "lodging",
        "other",
    ]
    note: str = Field(default="", max_length=10000)


class Review(BaseModel):
    source_id: str
    verdict: Literal["confirmed", "uncertain", "not_confirmed"]
    note: str = Field(default="", max_length=2000)


def source_id(record: dict[str, Any]) -> str:
    return hashlib.sha256(
        json.dumps(record, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


def install_adviser_routes(app: FastAPI, connect: Connect, authenticate: Authenticate) -> None:
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS grants(
          id TEXT PRIMARY KEY,
          owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          adviser_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          field_id TEXT NOT NULL, role TEXT NOT NULL, status TEXT NOT NULL,
          UNIQUE(owner_id,adviser_id,field_id));
        CREATE TABLE IF NOT EXISTS tasks(
          id TEXT PRIMARY KEY, grant_id TEXT NOT NULL REFERENCES grants(id) ON DELETE CASCADE,
          due_date TEXT NOT NULL, note TEXT NOT NULL, status TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS reviews(
          id TEXT PRIMARY KEY, grant_id TEXT NOT NULL REFERENCES grants(id) ON DELETE CASCADE,
          reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          source_id TEXT NOT NULL, source TEXT NOT NULL, verdict TEXT NOT NULL, note TEXT NOT NULL);
        """)

    def snapshot(db: sqlite3.Connection, owner: str) -> dict[str, Any]:
        row = db.execute("SELECT data FROM snapshots WHERE user_id=?", (owner,)).fetchone()
        return json.loads(row["data"]) if row and row["data"] else {}

    def access(
        db: sqlite3.Connection, grant_id: str, account: sqlite3.Row, edit: bool = False
    ) -> sqlite3.Row:
        grant = db.execute("SELECT * FROM grants WHERE id=?", (grant_id,)).fetchone()
        if grant is None:
            raise HTTPException(404, "Field access not found")
        if grant["owner_id"] == account["id"]:
            return grant
        if (
            grant["adviser_id"] != account["id"]
            or grant["status"] != "accepted"
            or (edit and grant["role"] != "edit")
        ):
            raise HTTPException(403, "This account does not have the required field permission")
        return grant

    def records(data: dict[str, Any], field: str) -> list[dict[str, Any]]:
        return [
            r
            for r in data.get("observations", [])
            if isinstance(r, dict) and r.get("field_id") == field
        ]

    @app.get("/workspace/collaboration")
    def collaboration(request: Request) -> dict[str, Any]:
        account = authenticate(request)
        with connect() as db:
            grants = db.execute(
                "SELECT g.*,o.username AS owner_name,a.username AS adviser_name FROM grants g "
                "JOIN users o ON o.id=g.owner_id JOIN users a ON a.id=g.adviser_id "
                "WHERE g.owner_id=? OR (g.adviser_id=? AND g.status!='revoked')",
                (account["id"], account["id"]),
            ).fetchall()
            visible = "g.owner_id=? OR (g.adviser_id=? AND g.status='accepted')"
            tasks = db.execute(
                "SELECT t.*,g.field_id,g.owner_id,g.adviser_id FROM tasks t "
                "JOIN grants g ON g.id=t.grant_id WHERE " + visible,
                (account["id"], account["id"]),
            ).fetchall()
            reviews = db.execute(
                "SELECT r.*,u.username AS reviewer_name FROM reviews r "
                "JOIN grants g ON g.id=r.grant_id JOIN users u ON u.id=r.reviewer_id WHERE "
                + visible,
                (account["id"], account["id"]),
            ).fetchall()
            fields = snapshot(db, account["id"]).get("saved_fields", [])
        return {
            "fields": fields,
            "grants": [dict(g) for g in grants],
            "tasks": [dict(t) for t in tasks],
            "reviews": [dict(r) for r in reviews],
        }

    @app.post("/workspace/invitations")
    def invite(request: Request, value: Invite) -> dict[str, str]:
        account = authenticate(request)
        with connect() as db:
            target = db.execute(
                "SELECT id FROM users WHERE username=?", (value.adviser.strip().lower(),)
            ).fetchone()
            if target is None or target["id"] == account["id"]:
                raise HTTPException(422, "Choose another existing local account")
            fields = snapshot(db, account["id"]).get("saved_fields", [])
            if not any(isinstance(f, dict) and f.get("field_id") == value.field_id for f in fields):
                raise HTTPException(404, "Sync this owned field before inviting an account")
            row = db.execute(
                "SELECT * FROM grants WHERE owner_id=? AND adviser_id=? AND field_id=?",
                (account["id"], target["id"], value.field_id),
            ).fetchone()
            identifier = row["id"] if row else str(uuid.uuid4())
            db.execute(
                "INSERT INTO grants VALUES(?,?,?,?,?,?) ON CONFLICT(owner_id,adviser_id,field_id) "
                "DO UPDATE SET role=excluded.role,status=excluded.status",
                (
                    identifier,
                    account["id"],
                    target["id"],
                    value.field_id,
                    value.role,
                    "pending",
                ),
            )
        return {"id": identifier}

    @app.post("/workspace/invitations/{identifier}/accept")
    def accept(request: Request, identifier: str) -> dict[str, bool]:
        account = authenticate(request)
        with connect() as db:
            row = db.execute("SELECT * FROM grants WHERE id=?", (identifier,)).fetchone()
            if row is None or row["adviser_id"] != account["id"] or row["status"] == "revoked":
                raise HTTPException(403, "Invitation is not available to this account")
            db.execute("UPDATE grants SET status='accepted' WHERE id=?", (identifier,))
        return {"ok": True}

    @app.delete("/workspace/invitations/{identifier}")
    def revoke(request: Request, identifier: str) -> dict[str, bool]:
        account = authenticate(request)
        with connect() as db:
            row = access(db, identifier, account)
            if row["owner_id"] != account["id"]:
                raise HTTPException(403, "Only the owner can revoke access")
            db.execute("UPDATE grants SET status='revoked' WHERE id=?", (identifier,))
        return {"ok": True}

    @app.get("/workspace/shared/{identifier}")
    def shared(request: Request, identifier: str) -> dict[str, Any]:
        account = authenticate(request)
        with connect() as db:
            grant = access(db, identifier, account)
            data = snapshot(db, grant["owner_id"])
            field = next(
                (
                    f
                    for f in data.get("saved_fields", [])
                    if isinstance(f, dict) and f.get("field_id") == grant["field_id"]
                ),
                None,
            )
            if field is None:
                raise HTTPException(404, "Field is no longer in the owner snapshot")
            observations = records(data, grant["field_id"])
        return {
            "field": field,
            "observations": [{"source_id": source_id(r), "record": r} for r in observations],
        }

    @app.post("/workspace/shared/{identifier}/observations")
    def finding(request: Request, identifier: str, value: Finding) -> dict[str, str]:
        account = authenticate(request)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            grant = access(db, identifier, account, edit=True)
            data = snapshot(db, grant["owner_id"])
            if not any(
                isinstance(f, dict) and f.get("field_id") == grant["field_id"]
                for f in data.get("saved_fields", [])
            ):
                raise HTTPException(404, "Field unavailable")
            record = {
                "schema_version": 1,
                "field_id": grant["field_id"],
                "observed_at": str(value.observed_at),
                "observer_type": value.observer_type,
                "symptom": value.symptom,
                "severity": None,
                "suspected_cause": "unknown",
                "note": value.note,
                "review_status": "unreviewed",
            }
            data.setdefault("observations", []).append(record)
            text = json.dumps(data, ensure_ascii=False)
            if len(text.encode()) > 5 * 1024 * 1024:
                raise HTTPException(413, "Owner snapshot is full")
            db.execute(
                "UPDATE snapshots SET revision=revision+1,data=? WHERE user_id=?",
                (text, grant["owner_id"]),
            )
        return {"source_id": source_id(record)}

    @app.post("/workspace/shared/{identifier}/reviews")
    def review(request: Request, identifier: str, value: Review) -> dict[str, str]:
        account = authenticate(request)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            grant = access(db, identifier, account, edit=True)
            original = next(
                (
                    r
                    for r in records(snapshot(db, grant["owner_id"]), grant["field_id"])
                    if source_id(r) == value.source_id
                ),
                None,
            )
            if original is None:
                raise HTTPException(404, "Original observation is unavailable")
            identifier_review = str(uuid.uuid4())
            db.execute(
                "INSERT INTO reviews VALUES(?,?,?,?,?,?,?)",
                (
                    identifier_review,
                    identifier,
                    account["id"],
                    value.source_id,
                    json.dumps(original, sort_keys=True),
                    value.verdict,
                    value.note,
                ),
            )
        return {"id": identifier_review}

    @app.post("/workspace/assignments")
    def assign(request: Request, value: Assignment) -> dict[str, str]:
        account = authenticate(request)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            grant = access(db, value.grant_id, account)
            if (
                grant["owner_id"] != account["id"]
                or grant["status"] != "accepted"
                or (grant["role"] != "edit")
            ):
                raise HTTPException(403, "Assign only accepted editable access that you own")
            identifier = str(uuid.uuid4())
            db.execute(
                "INSERT INTO tasks VALUES(?,?,?,?,?)",
                (
                    identifier,
                    value.grant_id,
                    str(value.due_date),
                    value.note,
                    "planned",
                ),
            )
        return {"id": identifier}

    @app.patch("/workspace/assignments/{identifier}")
    def task_status(request: Request, identifier: str, value: TaskStatus) -> dict[str, bool]:
        account = authenticate(request)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            task = db.execute("SELECT * FROM tasks WHERE id=?", (identifier,)).fetchone()
            if task is None:
                raise HTTPException(404, "Assignment not found")
            access(db, task["grant_id"], account, edit=True)
            db.execute("UPDATE tasks SET status=? WHERE id=?", (value.status, identifier))
        return {"ok": True}
