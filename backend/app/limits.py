"""Per-instance admission limits. Render runs one worker; Auth also has provider limits."""

import time
from collections import OrderedDict
from starlette.responses import JSONResponse


class RequestLimits:
    def __init__(self, app, max_bytes):
        self.app = app
        self.max_bytes = max_bytes
        self.windows = OrderedDict()

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or not scope["path"].startswith("/api/v1"):
            return await self.app(scope, receive, send)
        headers = dict(scope["headers"])
        length = headers.get(b"content-length", b"0")
        if not length.isdigit() or int(length) > self.max_bytes:
            return await JSONResponse({"detail": "Request exceeds upload limit"}, 413)(
                scope, receive, send
            )
        now = time.monotonic()
        client = (scope.get("client") or ["unknown"])[0]
        slot = self.windows.pop(client, (now, 0))
        start, count = slot if now - slot[0] < 60 else (now, 0)
        self.windows[client] = (start, count + 1)
        if len(self.windows) > 8192:
            self.windows.popitem(last=False)
        if count >= 240:
            return await JSONResponse(
                {"detail": "Request limit reached. Retry in a minute."}, 429
            )(scope, receive, send)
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
