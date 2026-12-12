from fastapi import Depends, HTTPException
from . import db
from .security import admin, manager, authorized_write
from .settings import settings
from .finance import SCHEMAS
from .linkage import model
from .automation import enabled


def register(app, p):
    @app.get(p + "/integrations")
    def integrations(user=Depends(admin)):
        s = settings()
        with db.engine().begin() as c:
            health = db.one(
                c,
                "select count(*) filter(where state='QUEUED') as queued,count(*) filter(where state='REVIEW') as review from concordat.documents where org=:org",
                org=user["org"],
            )
            buckets = db.rows(
                c,
                "select name, public from storage.buckets where id in (:a,:b)",
                a=s.storage_external_bucket,
                b=s.storage_generated_bucket,
            )
        return [
            dict(service="Supabase PostgreSQL", status="Connected"),
            dict(
                service="Private Storage",
                status="Private buckets verified"
                if len(buckets) == 2 and all(not b["public"] for b in buckets)
                else "Review bucket configuration",
            ),
            dict(
                service="Automatic document processing",
                status=f"{health['queued']} queued; {health['review']} for review",
            ),
            dict(
                service="Azure Document Intelligence",
                status="Configured"
                if s.azure_document_intelligence_enabled
                and s.azure_document_intelligence_key.get_secret_value()
                else "Local OCR",
            ),
            dict(
                service="Gemini",
                status="Configured"
                if s.genai_enabled and s.gemini_model and s.gemini_api_key.get_secret_value()
                else "Template fallback",
            ),
            dict(service="OpenRouter free fallback", status="Configured" if s.genai_enabled and s.openrouter_api_key.get_secret_value() else "Disabled"),
            dict(
                service="n8n",
                status="Configured" if enabled() else "Simulated delivery",
            ),
        ]

    @app.get(p + "/learning")
    def learning(user=Depends(manager)):
        with db.engine().begin() as c:
            learned = db.one(c,"select weights,report from concordat.desk_models where org=:org",org=user["org"]) or {}
            aliases = db.rows(
                c,
                "select alias,canonical,active,approval from concordat.aliases where org=:org order by alias",
                org=user["org"],
            )
        return {
            "model": learned.get("weights",model())["version"],
            "evaluation": learned.get("report",{}),
            "aliases": aliases,
            "instruments": list(SCHEMAS),
        }

    @app.post(p + "/learning/{alias}/retire")
    def retire(alias: str, user=Depends(manager)):
        with authorized_write(user,"operations_manager") as c:
            row = db.one(
                c,
                "update concordat.aliases set active=false where org=:org and alias=:alias and active returning alias",
                org=user["org"],
                alias=alias,
            )
            if not row:
                raise HTTPException(404, "Active alias unavailable")
            db.event(c, user, "learning.alias.retired", alias=alias)
        return {"active": False}
