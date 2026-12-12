"""Launch only disposable loopback application processes for the workforce browser test."""

import json
import os
import shutil
import subprocess
import sys
import time

import httpx


def exercise(accounts, code):
    site = "http://localhost:3187"
    api = "http://127.0.0.1:8127"
    common = {
        k: v
        for k, v in os.environ.items()
        if k.upper()
        in {
            "PATH",
            "SYSTEMROOT",
            "WINDIR",
            "COMSPEC",
            "TEMP",
            "TMP",
            "USERPROFILE",
            "APPDATA",
            "LOCALAPPDATA",
            "PROGRAMFILES",
            "PROGRAMFILES(X86)",
            "PATHEXT",
            "HOME",
        }
    }
    ui_env = common | {
        "NEXT_PUBLIC_API_BASE_URL": api + "/api/v1",
        "NEXT_PUBLIC_SUPABASE_URL": os.environ["SUPABASE_URL"],
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": os.environ["SUPABASE_PUBLISHABLE_KEY"],
        "NEXT_TELEMETRY_DISABLED": "1",
    }
    server_env = common | {
        k: os.environ[k]
        for k in [
            "DATABASE_URL",
            "SUPABASE_URL",
            "SUPABASE_PUBLISHABLE_KEY",
            "SUPABASE_SECRET_KEY",
        ]
    }
    server_env.update(
        CONCORDAT_LOCAL_ONLY="1",
        WORKFORCE_ORG_CODE=code,
        CORS_ALLOWED_ORIGINS=json.dumps([site]),
    )
    processes = []
    try:
        processes.append(
            subprocess.Popen(
                [
                    sys.executable,
                    "-m",
                    "uvicorn",
                    "backend.app.main:app",
                    "--host",
                    "127.0.0.1",
                    "--port",
                    "8127",
                    "--no-access-log",
                ],
                env=server_env,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        )
        processes.append(
            subprocess.Popen(
                [
                    shutil.which("node"),
                    "node_modules/next/dist/bin/next",
                    "dev",
                    "--port",
                    "3187",
                ],
                cwd="frontend",
                env=ui_env,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        )
        for target in (api + "/ready", site + "/login"):
            for _ in range(90):
                if any(p.poll() is not None for p in processes):
                    raise RuntimeError("Local test server exited before readiness")
                try:
                    if httpx.get(target, timeout=3).is_success:
                        break
                except httpx.HTTPError:
                    pass
                time.sleep(1)
            else:
                raise RuntimeError("Local test server did not become ready")
        # GoTrue correctly rejects re-use of the OTP already consumed during setup.
        time.sleep(31 - time.time() % 30)
        credentials = {
            k: {field: v[field] for field in ("employee", "password", "totp")}
            for k, v in accounts.items()
        }
        env = ui_env | {
            "TEST_SITE": site,
            "WORKFORCE_JOINER": "nb009@" + code.lower() + ".example",
            "WORKFORCE_MAILPIT": os.environ["WORKFORCE_MAILPIT"],
            "CONCORDAT_QA_ACCOUNTS": json.dumps(
                {
                    "analyst": credentials["NB003"],
                    "operations_manager": credentials["NB005"],
                    "administrator": credentials["NB-ADM-001"],
                }
            ),
        }
        subprocess.run(
            [
                shutil.which("node"),
                "node_modules/@playwright/test/cli.js",
                "test",
                "--reporter=line",
            ],
            cwd="frontend",
            env=env,
            check=True,
            timeout=480,
        )
    finally:
        for proc in reversed(processes):
            proc.terminate()
            proc.wait(timeout=15)
