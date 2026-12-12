"""Local delivery adapter test. Outbound HTTPS is replaced with a recording sink."""

import json
import secrets
import time
from unittest.mock import patch
from uuid import uuid4

import httpx
from pydantic import SecretStr

from backend.app import automation, db
from backend.app.settings import settings


def verify_delivery(api, org, manager, expect):
    key = secrets.token_hex(32)
    with db.engine().begin() as c:
        case = db.one(
            c,
            "select id from concordat.cases where org=:org and state='ASSIGNED' limit 1",
            org=org,
        )
        assert case
        message = db.one(
            c,
            "insert into concordat.outbox(org,case_id,body) values(:org,:case,'Fixture') returning id",
            org=org,
            case=case["id"],
        )
    delivered = []

    def sink(url, content, headers, timeout):
        assert url == "https://sink.invalid/fixture"
        assert automation.verify(
            key,
            headers["X-Concordat-Timestamp"],
            content,
            headers["X-Concordat-Signature"],
        )
        assert headers["Idempotency-Key"] == str(message["id"])
        delivered.append(content)
        return httpx.Response(503 if len(delivered) == 1 else 200)

    with (
        patch.multiple(
            settings(),
            n8n_enabled=True,
            n8n_events_webhook_url="https://sink.invalid/fixture",
            n8n_webhook_signing_secret=SecretStr(key),
            n8n_inbound_signing_secret=SecretStr(key),
        ),
        patch.object(automation.httpx, "post", side_effect=sink),
    ):
        for state in ("PENDING", "DELIVERED", "EMPTY"):
            assert (
                expect(
                    api.post("/api/v1/automation/deliver", headers=manager), 200
                ).json()["state"]
                == state
            )
        assert len(delivered) == 2 and delivered[0] == delivered[1]
        body = json.dumps(
            {
                "event_id": str(uuid4()),
                "message_id": str(message["id"]),
                "reply": "Reviewed fixture",
            }
        ).encode()
        ts = str(int(time.time()))
        headers = {
            "X-Concordat-Timestamp": ts,
            "X-Concordat-Signature": automation.signature(key, ts, body),
        }
        expect(api.post("/api/v1/automation/reply", content=body), 401)
        for _ in range(2):
            expect(
                api.post("/api/v1/automation/reply", headers=headers, content=body), 200
            )
    with db.engine().connect() as c:
        assert (
            db.one(
                c,
                "select count(*) as n from concordat.events where org=:org and entity=:case and event='counterparty.response.received'",
                org=org,
                case=case["id"],
            )["n"]
            == 1
        )
    print("PASS signed delivery retry, stable idempotency key and webhook replay")
