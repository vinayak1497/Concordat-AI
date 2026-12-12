"""Human-authored outreach is queued explicitly. Signed callbacks can only record replies."""

import hashlib, hmac, json, time
from uuid import UUID
import httpx
from fastapi import Depends, HTTPException, Request
from pydantic import BaseModel, Field
from . import db
from .security import manager, authorized_write
from .settings import settings


def enabled():
    s = settings()
    return bool(
        s.n8n_enabled
        and s.n8n_events_webhook_url.startswith("https://")
        and s.n8n_webhook_signing_secret.get_secret_value()
        and s.n8n_inbound_signing_secret.get_secret_value()
    )


def signature(secret, ts, body):
    return hmac.new(
        secret.encode(), str(ts).encode() + b"." + body, hashlib.sha256
    ).hexdigest()


def verify(secret, ts, body, sig, now=None):
    return bool(
        secret
        and ts.isdecimal()
        and len(ts) <= 12
        and abs((now if now is not None else time.time()) - int(ts))
        <= settings().webhook_max_clock_skew_seconds
        and hmac.compare_digest(signature(secret, ts, body), sig)
    )


class Reply(BaseModel):
    event_id: UUID
    message_id: UUID
    reply: str = Field(min_length=3, max_length=2000)


def register(app, prefix):
    @app.post(prefix + "/automation/deliver")
    def deliver(user=Depends(manager)):
        if not enabled():
            return {"mode": "simulated"}
        with authorized_write(user,"operations_manager") as c:
            row = db.one(
                c,
                "select * from concordat.outbox where org=:org and state='PENDING' order by created_at limit 1 for update skip locked",
                org=user["org"],
            )
            if not row:
                return {"state": "EMPTY"}
            body = json.dumps(
                dict(
                    id=str(row["id"]),
                    event="clarification.requested",
                    message=row["body"],
                )
            ).encode()
            ts = str(int(time.time()))
            try:
                r = httpx.post(
                    settings().n8n_events_webhook_url,
                    content=body,
                    headers={
                        "Content-Type": "application/json",
                        "X-Concordat-Timestamp": ts,
                        "X-Concordat-Signature": signature(
                            settings().n8n_webhook_signing_secret.get_secret_value(),
                            ts,
                            body,
                        ),
                        "Idempotency-Key": str(row["id"]),
                    },
                    timeout=6,
                )
                ok = r.is_success
            except httpx.HTTPError:
                ok = False
            state = (
                "DELIVERED"
                if ok
                else "DEAD_LETTER"
                if row["attempts"] >= 2
                else "PENDING"
            )
            db.one(
                c,
                "update concordat.outbox set state=:state,attempts=attempts+1 where id=:id returning id",
                state=state,
                id=row["id"],
            )
            db.event(
                c,
                user,
                "communication.delivery",
                row["case_id"],
                message_id=row["id"],
                state=state,
            )
            return {"state": state}

    @app.post(prefix + "/automation/reply")
    async def receive(request: Request):
        if not enabled():
            raise HTTPException(404, "Automation unavailable")
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > 10000:
                raise HTTPException(413, "Reply too large")
        if not verify(
            settings().n8n_inbound_signing_secret.get_secret_value(),
            request.headers.get("X-Concordat-Timestamp", ""),
            body,
            request.headers.get("X-Concordat-Signature", ""),
        ):
            raise HTTPException(401, "Invalid callback signature")
        reply = Reply.model_validate_json(body)
        with db.engine().begin() as c:
            msg = db.one(
                c, "select * from concordat.outbox where id=:id", id=reply.message_id
            )
            if not msg:
                raise HTTPException(404, "Unknown clarification")
            record = db.one(
                c,
                "insert into concordat.webhook_receipts(id,message_id) values(:id,:mid) on conflict do nothing returning id",
                id=reply.event_id,
                mid=reply.message_id,
            )
            if record:
                db.one(
                    c,
                    "update concordat.cases set state='UNDER_INVESTIGATION',updated_at=now() where id=:id and state='AWAITING_COUNTERPARTY' returning id",
                    id=msg["case_id"],
                )
                db.event(
                    c,
                    {"id": None, "role": "automation", "org": msg["org"]},
                    "counterparty.response.received",
                    msg["case_id"],
                    reply=reply.reply,
                )
        return {"received": True}
