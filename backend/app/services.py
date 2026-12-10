from datetime import datetime, timezone
from urllib.parse import quote
import httpx
from fastapi import HTTPException
from pydantic import BaseModel, Field
from .settings import settings
from .db import reserve


def supa(path, method="GET", *, admin=True, bearer=None, **kwargs):
    cfg = settings()
    secret = (
        cfg.supabase_secret_key if admin else cfg.supabase_publishable_key
    ).get_secret_value()
    headers = {"apikey": secret, **kwargs.pop("headers", {})}
    if bearer:
        headers["Authorization"] = "Bearer " + bearer
    elif secret.startswith("ey"):
        headers["Authorization"] = "Bearer " + secret
    try:
        response = httpx.request(
            method,
            str(cfg.supabase_url).rstrip("/") + path,
            headers=headers,
            timeout=20,
            **kwargs,
        )
    except httpx.HTTPError:
        raise HTTPException(503, "Supabase is unavailable")
    if not response.is_success:
        if not admin and response.status_code in (400, 401, 403):
            raise HTTPException(401, "Please sign in again")
        raise HTTPException(
            503, "Supabase request failed (" + str(response.status_code) + ")"
        )
    return response


def object_path(bucket, path):
    return "/storage/v1/object/" + quote(bucket, safe="") + "/" + quote(path, safe="/")


def save(bucket, path, data, mime):
    supa(
        object_path(bucket, path),
        "POST",
        content=data,
        headers={"Content-Type": mime, "x-upsert": "true"},
    )


def read(bucket, path):
    return supa(object_path(bucket, path)).content


def signed(bucket, path):
    resp = supa(
        object_path(bucket, path).replace("/object/", "/object/sign/", 1),
        "POST",
        json={"expiresIn": settings().storage_signed_url_ttl_seconds},
    ).json()
    return str(settings().supabase_url).rstrip("/") + "/storage/v1" + resp["signedURL"]


class Advice(BaseModel):
    hypothesis: str = Field(max_length=480)
    next_step: str = Field(max_length=480)


def explain(rows, outcome):
    fields = [r["field"] for r in rows if r["status"] != "MATCHED"]
    result = dict(
        provider="Template",
        facts="Review " + ", ".join(fields) + "."
        if fields
        else outcome.replace("_", " ").title() + ".",
        hypothesis="A revised confirmation or a capture error may explain the difference.",
        next_step="Compare the source evidence and request written clarification.",
        evidence=fields,
    )
    cfg = settings()
    if not (
        cfg.genai_enabled
        and cfg.gemini_model
        and cfg.gemini_api_key.get_secret_value()
        and fields
    ):
        return result
    try:
        if not reserve(
            "gemini",
            datetime.now(timezone.utc).date().isoformat(),
            1,
            cfg.genai_max_requests_per_day,
        ):
            return result
        from google import genai
        from google.genai import types

        # Only schema field names and enum statuses leave the service.
        with genai.Client(
            api_key=cfg.gemini_api_key.get_secret_value(),
            http_options=types.HttpOptions(timeout=cfg.genai_timeout_seconds * 1000),
        ) as client:
            reply = client.models.generate_content(
                model=cfg.gemini_model,
                contents="A trade confirmation differs on these controlled field names: "
                + ", ".join(fields)
                + ". Suggest a possible cause and a verification step. No amounts or claims about people.",
                config=types.GenerateContentConfig(
                    response_mime_type="application/json", response_schema=Advice
                ),
            )
            result.update(
                Advice.model_validate_json(reply.text).model_dump(), provider="Gemini"
            )
    except Exception:
        pass
    return result
