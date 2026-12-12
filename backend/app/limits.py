"""Per-instance admission limits. Render runs one worker; Auth also has provider limits."""

import asyncio
import time
from collections import OrderedDict
from uuid import uuid4

from starlette.responses import JSONResponse

from .db import request_id


class RequestLimits:
    def __init__(self, app, max_bytes):
        self.app = app
        self.max_bytes = max_bytes
        self.windows = OrderedDict()

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not scope["path"].startswith("/api/v1"):
            return await self.app(scope, receive, send)
        correlation = uuid4().hex
        request_id.set(correlation)
        original_send = send

        async def send(message):
            if message["type"] == "http.response.start":
                message.setdefault("headers", []).extend(
                    [
                        (b"cache-control", b"no-store"),
                        (b"x-request-id", correlation.encode()),
                    ]
                )
            await original_send(message)

        scope.setdefault("state", {})["correlation_id"] = correlation
        headers = dict(scope["headers"])
        length = headers.get(b"content-length", b"0")
        if not length.isdigit() or int(length) > self.max_bytes:
            return await JSONResponse({"detail": "Request exceeds upload limit"}, 413)(
                scope, receive, send
            )
        now = time.monotonic()
        client = (scope.get("client") or ["unknown"])[0]
        auth_path = scope["path"] in (
            "/api/v1/auth/login",
            "/api/v1/auth/password",
            "/api/v1/auth/recover",
            "/api/v1/auth/accept-invite",
        )
        key = (client, scope["path"] if auth_path else "general")
        slot = self.windows.pop(key, (now, 0))
        start, count = slot if now - slot[0] < 60 else (now, 0)
        self.windows[key] = (start, count + 1)
        if len(self.windows) > 8192:
            self.windows.popitem(last=False)
        if count >= (10 if auth_path else 240):
            return await JSONResponse(
                {"detail": "Request limit reached. Retry in a minute."}, 429
            )(scope, receive, send)
        if auth_path and count >= 4:
            await asyncio.sleep(min(2, 0.125 * 2 ** (count - 4)))
        if scope["method"] in ("POST", "PATCH") and not length.isdigit():
            return await JSONResponse({"detail": "Invalid request length"}, 400)(
                scope, receive, send
            )
        # Buffer bounded request bodies before multipart parsing, including chunked transfers.
        if scope["method"] in ("POST", "PATCH"):
            chunks = bytearray()
            while True:
                message = await receive()
                if message["type"] == "http.disconnect":
                    return
                chunks.extend(message.get("body", b""))
                if len(chunks) > self.max_bytes:
                    return await JSONResponse(
                        {"detail": "Request exceeds upload limit"}, 413
                    )(scope, receive, send)
                if not message.get("more_body"):
                    break
            delivered = False

            async def bounded():
                nonlocal delivered
                if delivered:
                    return await receive()
                delivered = True
                return {
                    "type": "http.request",
                    "body": bytes(chunks),
                    "more_body": False,
                }

            return await self.app(scope, bounded, send)
        return await self.app(scope, receive, send)
