"""Exercise the local Auth provider with a synthetic identity that has no workforce access."""

import secrets
from uuid import uuid4

import httpx
from fastapi.testclient import TestClient

from backend.app import db
from backend.app.main import app
from backend.app.settings import settings
from scripts.bootstrap import local_only


def verify():
    local_only()
    from backend.app.passwords import screen
    from fastapi import HTTPException
    from unittest.mock import patch

    for expected in [422, 503]:
        try:
            if expected == 422:
                screen("1234567890" * 2)
            else:
                with patch(
                    "backend.app.passwords.httpx.get",
                    side_effect=httpx.ReadTimeout("fixture"),
                ):
                    screen(secrets.token_urlsafe(25))
        except HTTPException as exc:
            assert exc.status_code == expected
        else:
            raise AssertionError("Compromised password or outage accepted")
    print("PASS real breached password denial and fail-closed service outage")
    cfg = settings()
    url = str(cfg.supabase_url).rstrip("/")
    headers = {"apikey": cfg.supabase_publishable_key.get_secret_value()}
    email = uuid4().hex + "@policy.example"
    api = TestClient(app)
    with httpx.Client(base_url=url, headers=headers, timeout=15) as client:
        for path, body in (
            ("/auth/v1/signup", {}),
            ("/auth/v1/otp", {"email": email, "create_user": True}),
        ):
            response = client.post(path, json=body)
            assert response.status_code in (400, 401, 403, 422), (
                "Unexpected signup response"
            )
        with db.engine().connect() as c:
            assert not db.one(
                c, "select id from auth.users where email=:email", email=email
            )
        # This identity has no directory row or application grant.
        secret = cfg.supabase_secret_key.get_secret_value()
        privileged = {"apikey": secret, "Authorization": "Bearer " + secret}
        initial = secrets.token_hex(32)
        created = client.post(
            "/auth/v1/admin/users",
            headers=privileged,
            json={"email": email, "email_confirm": True, "password": initial},
        )
        assert created.is_success, "Could not initialize isolated provider fixture"
        login = client.post(
            "/auth/v1/token?grant_type=password",
            json={"email": email, "password": initial},
        )
        assert login.is_success, "64-character login failed"
        session = {"Authorization": "Bearer " + login.json()["access_token"]}
        assert api.get("/api/v1/me", headers=session).status_code == 403
        assert api.get("/api/v1/auth/session", headers=session).status_code == 403
        for password in (secrets.token_hex(7), secrets.token_hex(37), "é" * 37):
            response = client.put(
                "/auth/v1/user", headers=session, json={"password": password}
            )
            assert response.status_code in (400, 422), (
                "Password boundary was not enforced by Auth"
            )
        with db.engine().connect() as c:
            assert not db.one(
                c,
                "select id from concordat.profiles where id=:id",
                id=created.json()["id"],
            )
    unknown = "MISSING-" + uuid4().hex
    for i in range(11):
        response = api.post(
            "/api/v1/auth/login",
            json={"employee_id": unknown, "password": secrets.token_urlsafe(24)},
        )
        assert response.status_code == (429 if i == 10 else 401)
        assert "no-store" in response.headers["cache-control"]
        assert response.headers["x-request-id"]
        if i == 0:
            with db.engine().connect() as c:
                event = db.one(
                    c,
                    """select event,actor,reason,org from concordat.security_events
                    where correlation_id=cast(:id as uuid)""",
                    id=response.headers["x-request-id"],
                )
                assert event == {
                    "event": "password.denied",
                    "actor": None,
                    "reason": None,
                    "org": None,
                }
            print("PASS request ID resolves to a credential-free denial audit record")
    print(
        "PASS anonymous and OTP signup denial, 64-character login, short and >72-byte password denial, unmapped Auth denial and throttling"
    )


if __name__ == "__main__":
    verify()
