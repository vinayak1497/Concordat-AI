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

## Connected workflows

To connect a desk's trade capture system, set server-side `OMS_ORGANIZATION_ID` to its organization UUID, `OMS_PROVIDER` to the source name, and `OMS_API_BASE_URL` to its HTTPS endpoint. The adapter requests `GET /trades?offset=0&limit=30` and expects an array of canonical trade records as illustrated in `sample-data`. Set `OMS_API_TOKEN` for bearer authentication. The mock provider generates demonstration trades. Analysts can also import their desk's executions through the blotter.

With `GENAI_ENABLED=true` and a positive daily request cap, discrepancy explanations try Gemini first and OpenRouter's free router second. Both receive only disputed schema field names. Actual values remain in the local evidence summary. The case records which provider supplied its advice.

New exceptions route to an approved desk analyst by open workload. Supabase checks overdue settlement dates hourly. Staff can record outreach sent through their existing channels and log the reply. Configured n8n installations can queue requests for signed delivery. Independent approvals can establish a counterparty alias or a reusable reference within a desk. Every new confirmation still undergoes financial comparison.

## Automatic processing and desk retraining

While the API is running, its worker wakes on upload and checks the persistent queue every 20 seconds. It resumes queued work on service startup. A suspended free Render instance resumes when it receives traffic. The inbox refreshes queued document status automatically.

Each independent approval that resolves a trade refreshes the organization's model using up to 120 distinct approved executions. With five or more, Concordat fits logistic weights on the earliest training trades, validates the candidate against the bundled baseline, and evaluates both on the newest 20 percent (rounded up). The validation trade is separate from the test set. Each stored case records its model version. Under Learning, extraction agreement compares original fields with approved terms, which can include legitimate economic corrections. The end-to-end verifier also measures extraction against known source values on independent synthetic documents.
