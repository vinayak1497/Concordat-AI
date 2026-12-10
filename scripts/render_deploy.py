"""Provision the free Render API from main. Backend secrets go directly to Render CLI."""

import argparse, json, subprocess
from backend.app.settings import Settings
from dotenv import dotenv_values
from pathlib import Path


def run(origin, admin_email):
    cfg = dotenv_values(Path("Secrets/.env"))
    if Path(".env.local").exists():
        cfg.update(dotenv_values(".env.local"))
    allowed = {k.upper() for k in Settings.model_fields}
    values = {
        k: v
        for k, v in cfg.items()
        if k in allowed and v and k != "BOOTSTRAP_ADMIN_PASSWORD"
    }
    values.update(
        CORS_ALLOWED_ORIGINS=json.dumps([origin, "http://localhost:3000"]),
        BOOTSTRAP_ADMIN_EMAIL=admin_email,
    )
    args = [
        "render",
        "services",
        "create",
        "--name",
        "concordat-ai-api",
        "--type",
        "web_service",
        "--runtime",
        "docker",
        "--repo",
        "https://github.com/vinayak1497/Concordat-AI",
        "--branch",
        "main",
        "--root-directory",
        "backend",
        "--plan",
        "free",
        "--region",
        "singapore",
        "--health-check-path",
        "/health",
        "--confirm",
        "-o",
        "json",
    ]
    for k, v in values.items():
        args += ["--env-var", f"{k}={v}"]
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode:
        error = result.stderr or result.stdout
        for v in values.values():
            if len(v) > 4:
                error = error.replace(v, "[redacted]")
        raise SystemExit(error[:750])
    data = json.loads(result.stdout)
    service = data.get("service", data)
    print(
        "Render service",
        service.get("id"),
        service.get("serviceDetails", {}).get("url"),
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--origin", required=True)
    p.add_argument("--admin-email", required=True)
    a = p.parse_args()
    run(a.origin, a.admin_email)
