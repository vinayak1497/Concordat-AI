"""Prepare the three frontend-safe values locally or in Vercel without printing credentials."""

import argparse, subprocess, shutil
from pathlib import Path
from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parents[1]


def configure(api, vercel):
    cfg = dotenv_values(ROOT / "Secrets" / ".env")
    values = {
        "NEXT_PUBLIC_SUPABASE_URL": cfg["SUPABASE_URL"],
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": cfg["SUPABASE_PUBLISHABLE_KEY"],
        "NEXT_PUBLIC_API_BASE_URL": api.rstrip("/").removesuffix("/api/v1") + "/api/v1",
    }
    if vercel:
        for k, v in values.items():
            r = subprocess.run(
                [
                    shutil.which("vercel.cmd") or "vercel",
                    "env",
                    "add",
                    k,
                    "production",
                    "--force",
                    "--yes",
                ],
                input=v.encode(),
                cwd=ROOT / "frontend",
                capture_output=True,
            )
            if r.returncode:
                raise SystemExit(f"Vercel rejected {k}")
    else:
        path = ROOT / "frontend" / ".env.development.local"
        path.write_text("".join(k + "=" + v + "\n" for k, v in values.items()))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--api", default="http://localhost:8000")
    p.add_argument("--vercel", action="store_true")
    a = p.parse_args()
    configure(a.api, a.vercel)
