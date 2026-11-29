from __future__ import annotations

import secrets
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from cropews.local_workspace import create_app


def account(client: TestClient, name: str) -> dict[str, str]:
    response = client.post(
        "/workspace/register",
        json={
            "username": name,
            "password": secrets.token_urlsafe(20),
        },
    )
    assert response.status_code == 200
    return {"Authorization": "Bearer " + response.json()["token"]}


def payload() -> dict:
    return {
        "schema_version": 1,
        "exported_at": "2026-11-29T00:00:00Z",
        "saved_fields": [],
        "checks": {},
        "observations": [],
        "groups": [],
        "excluded": [],
    }


def test_two_accounts_keep_snapshots_private_and_detect_conflicts(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path / "workspace.db")) as client:
        first = account(client, "farmer")
        second = account(client, "adviser")
        assert client.get("/workspace/state").status_code == 401
        saved = client.put(
            "/workspace/state", headers=first, json={"revision": 0, "data": payload()}
        )
        assert saved.json() == {"revision": 1}
        assert client.get("/workspace/state", headers=second).json()["data"] is None
        stale = client.put(
            "/workspace/state", headers=first, json={"revision": 0, "data": payload()}
        )
        assert stale.status_code == 409
        assert client.get("/workspace/state", headers=first).json()["revision"] == 1
        assert client.get("/workspace/state", headers=first).headers["cache-control"] == "no-store"


def test_deleted_snapshot_cannot_be_resurrected_by_stale_client(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path / "workspace.db")) as client:
        auth = account(client, "farmer")
        client.put("/workspace/state", headers=auth, json={"revision": 0, "data": payload()})
        assert client.delete("/workspace/state", headers=auth).json()["revision"] == 2
        assert (
            client.put(
                "/workspace/state", headers=auth, json={"revision": 1, "data": payload()}
            ).status_code
            == 409
        )
        assert client.get("/workspace/state", headers=auth).json()["data"] is None
        assert client.delete("/workspace/account", headers=auth).status_code == 200
        assert client.get("/workspace/state", headers=auth).status_code == 401


def test_login_logout_and_persistence(tmp_path: Path) -> None:
    database = tmp_path / "workspace.db"
    password = secrets.token_urlsafe(20)
    with TestClient(create_app(database)) as client:
        registered = client.post(
            "/workspace/register",
            json={
                "username": "farmer",
                "password": password,
            },
        ).json()
        headers = {"Authorization": "Bearer " + registered["token"]}
        client.put("/workspace/state", headers=headers, json={"revision": 0, "data": payload()})
        assert client.post("/workspace/logout", headers=headers).status_code == 200
        assert client.get("/workspace/state", headers=headers).status_code == 401
    with TestClient(create_app(database)) as client:
        signed = client.post(
            "/workspace/login",
            json={
                "username": "farmer",
                "password": password,
            },
        ).json()
        headers = {"Authorization": "Bearer " + signed["token"]}
        assert client.get("/workspace/state", headers=headers).json()["data"] == payload()
        assert (
            client.post(
                "/workspace/login",
                json={
                    "username": "farmer",
                    "password": secrets.token_urlsafe(20),
                },
            ).status_code
            == 401
        )


@pytest.mark.parametrize("revision", [-1, "invalid"])
def test_invalid_revision_is_rejected(tmp_path: Path, revision: object) -> None:
    with TestClient(create_app(tmp_path / "workspace.db")) as client:
        auth = account(client, "farmer")
        assert (
            client.put(
                "/workspace/state", headers=auth, json={"revision": revision, "data": payload()}
            ).status_code
            == 422
        )
