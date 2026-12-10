# Concordat AI

An operations desk for comparing external confirmations with internal trades, investigating discrepancies, and independently approving financial corrections.

[Open the platform](https://concordat-ai.vercel.app) · [API reference](https://concordat-ai-api.onrender.com/docs) · [Architecture](docs/SYSTEM_ARCHITECTURE.md)

## Run locally on Windows

From the repository root, with the configured services in `Secrets/.env`, start the API in one PowerShell window.

```powershell
uv venv --python 3.12 .venv
uv pip install -r backend/requirements-dev.txt
.venv/Scripts/python -m uvicorn backend.app.main:app --port 8000
```

In another window, prepare the public configuration and start Next.js.

```powershell
.venv/Scripts/python scripts/public_env.py
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000/login. Supabase verifies the credentials. Approved administrators enter `/admin`, analysts and operations managers enter their role-specific workspace, and pending accounts see their approval status.

## Verification

From the root run `.venv/Scripts/python -m pytest -q backend/tests`. In `frontend`, run `npm test` and `npm run build`. The public browser suite runs with `npx playwright test public.spec.ts` against a running site. The authenticated integration suite provisions a separate synthetic QA desk.
