from __future__ import annotations

import secrets
from pathlib import Path

from fastapi.testclient import TestClient

from cropews.local_workspace import create_app


def setup(client: TestClient) -> tuple[dict, dict, dict]:
    headers = []
    for name in ["owner", "adviser", "outsider"]:
        response = client.post(
            "/workspace/register",
            json={
                "username": name,
                "password": secrets.token_urlsafe(20),
            },
        )
        headers.append({"Authorization": "Bearer " + response.json()["token"]})
    snapshot = {
        "schema_version": 1,
        "saved_fields": [
            {"field_id": "a", "name": "A", "district": "Soest"},
            {"field_id": "private", "name": "Private B", "district": "Soest"},
        ],
        "checks": {},
        "observations": [
            {
                "schema_version": 1,
                "field_id": "a",
                "observed_at": "2026-11-29",
                "observer_type": "farmer",
                "symptom": "standing_water",
                "severity": None,
                "suspected_cause": "unknown",
                "review_status": "unreviewed",
                "note": "Original finding",
            },
            {"field_id": "private", "note": "NEVER SHARE THIS"},
        ],
    }
    assert (
        client.put(
            "/workspace/state", headers=headers[0], json={"revision": 0, "data": snapshot}
        ).status_code
        == 200
    )
    return headers[0], headers[1], headers[2]


def invite(client: TestClient, owner: dict, adviser: dict, role: str) -> str:
    response = client.post(
        "/workspace/invitations",
        headers=owner,
        json={"adviser": "adviser", "field_id": "a", "role": role},
    )
    assert response.status_code == 200
    identifier = response.json()["id"]
    assert client.get("/workspace/shared/" + identifier, headers=adviser).status_code == 403
    assert (
        client.post("/workspace/invitations/" + identifier + "/accept", headers=adviser).status_code
        == 200
    )
    return identifier


def test_view_only_and_revocation_are_enforced_server_side(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path / "workspace.db")) as client:
        owner, adviser, outsider = setup(client)
        identifier = invite(client, owner, adviser, "view")
        shared = client.get("/workspace/shared/" + identifier, headers=adviser)
        assert shared.status_code == 200
        assert "NEVER SHARE" not in shared.text
        assert client.get("/workspace/shared/" + identifier, headers=outsider).status_code == 403
        source = shared.json()["observations"][0]["source_id"]
        assert (
            client.post(
                "/workspace/shared/" + identifier + "/reviews",
                headers=adviser,
                json={"source_id": source, "verdict": "confirmed"},
            ).status_code
            == 403
        )
        assert (
            client.post(
                "/workspace/shared/" + identifier + "/observations",
                headers=adviser,
                json={"observed_at": "2026-11-29", "symptom": "wilting"},
            ).status_code
            == 403
        )
        assert (
            client.delete("/workspace/invitations/" + identifier, headers=outsider).status_code
            == 403
        )
        assert (
            client.delete("/workspace/invitations/" + identifier, headers=owner).status_code == 200
        )
        assert client.get("/workspace/shared/" + identifier, headers=adviser).status_code == 403


def test_assignment_review_and_new_finding_keep_original_separate(tmp_path: Path) -> None:
    with TestClient(create_app(tmp_path / "workspace.db")) as client:
        owner, adviser, outsider = setup(client)
        identifier = invite(client, owner, adviser, "edit")
        before = client.get("/workspace/state", headers=owner).json()
        original = before["data"]["observations"][0]
        shared = client.get("/workspace/shared/" + identifier, headers=adviser).json()
        source = shared["observations"][0]["source_id"]
        assert (
            client.post(
                "/workspace/shared/" + identifier + "/reviews",
                headers=adviser,
                json={
                    "source_id": source,
                    "verdict": "uncertain",
                    "note": "Needs another inspection",
                },
            ).status_code
            == 200
        )
        assert client.get("/workspace/state", headers=owner).json() == before
        reviews = client.get("/workspace/collaboration", headers=owner).json()["reviews"]
        assert reviews[0]["verdict"] == "uncertain"
        assert original["review_status"] == "unreviewed"
        assignment = client.post(
            "/workspace/assignments",
            headers=owner,
            json={"grant_id": identifier, "due_date": "2026-12-01"},
        )
        assert assignment.status_code == 200
        task = assignment.json()["id"]
        assert (
            client.patch(
                "/workspace/assignments/" + task, headers=outsider, json={"status": "completed"}
            ).status_code
            == 403
        )
        assert (
            client.patch(
                "/workspace/assignments/" + task, headers=adviser, json={"status": "completed"}
            ).status_code
            == 200
        )
        assert (
            client.patch(
                "/workspace/assignments/" + task, headers=owner, json={"status": "cancelled"}
            ).status_code
            == 200
        )
        assert (
            client.post(
                "/workspace/shared/" + identifier + "/observations",
                headers=adviser,
                json={
                    "observed_at": "2026-11-29",
                    "symptom": "wilting",
                    "note": "Adviser finding",
                    "field_id": "private",
                },
            ).status_code
            == 200
        )
        after = client.get("/workspace/state", headers=owner).json()
        assert after["revision"] == before["revision"] + 1
        assert after["data"]["observations"][0] == original
        assert after["data"]["observations"][-1]["review_status"] == "unreviewed"
        assert after["data"]["observations"][-1]["field_id"] == "a"
        invite(client, owner, adviser, "view")
        assert (
            client.patch(
                "/workspace/assignments/" + task, headers=adviser, json={"status": "planned"}
            ).status_code
            == 403
        )
        client.delete("/workspace/invitations/" + identifier, headers=owner)
        assert (
            client.patch(
                "/workspace/assignments/" + task, headers=adviser, json={"status": "planned"}
            ).status_code
            == 403
        )
        assert client.get("/workspace/collaboration", headers=adviser).json()["reviews"] == []
        assert client.get("/workspace/collaboration", headers=owner).json()["reviews"]
