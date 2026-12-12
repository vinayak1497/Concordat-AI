from datetime import datetime, timezone
from urllib.parse import quote
import httpx
from sqlalchemy.exc import SQLAlchemyError
from fastapi import HTTPException
from pydantic import BaseModel, Field
from .settings import settings
from .db import reserve


supabase_http = httpx.Client(timeout=20, limits=httpx.Limits(max_connections=16, max_keepalive_connections=8, keepalive_expiry=60))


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
        request = httpx.Request(
            method,
            str(cfg.supabase_url).rstrip("/") + path,
            headers=headers,
            **kwargs,
        )
        response = supabase_http.send(request)
    except httpx.HTTPError:
        raise HTTPException(503, "Supabase is unavailable")
    if not response.is_success:
        if not admin and response.status_code in (400, 401, 403, 422):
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
    if fields:
        details=[f"{r['field']}: internal {r.get('internal') or 'missing'}, external {r.get('external') or 'missing'}" for r in rows if r["status"]!="MATCHED"]
        result["facts"]="; ".join(details)+"."
        if "settlement_instruction" in fields:
            result["next_step"]="Verify the instruction against the approved SSI master before releasing the confirmation."
        elif any(k in fields for k in ("forward_rate","sell_amount","price","quantity")):
            result["next_step"]="Reconcile the disputed economics against the execution record and obtain the counterparty's corrected confirmation."
    cfg = settings()
    if not (
        cfg.genai_enabled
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
            raise ValueError("Gemini budget exhausted")
        if not cfg.gemini_model or not cfg.gemini_api_key.get_secret_value():
            raise ValueError("Gemini unavailable")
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
        key = cfg.openrouter_api_key.get_secret_value()
        if key:
            try:
                if not reserve("openrouter",datetime.now(timezone.utc).date().isoformat(),1,cfg.genai_max_requests_per_day):
                    return result
                response = httpx.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={"Authorization": "Bearer " + key},
                    json={"model":"openrouter/free","max_tokens":400,
                          "response_format":{"type":"json_object"},
                          "messages":[{"role":"user","content":"Return JSON with string keys hypothesis and next_step. Suggest a possible cause and verification step for discrepancies in these schema fields only: "+", ".join(fields)}]},
                    timeout=cfg.genai_timeout_seconds,
                )
                response.raise_for_status()
                advice=Advice.model_validate_json(response.json()["choices"][0]["message"]["content"])
                result.update(advice.model_dump(),provider="OpenRouter")
            except (SQLAlchemyError, httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
                pass
    return result
