# Concordat AI

An operations desk for comparing external confirmations with internal trades, investigating discrepancies, and independently approving financial corrections.

[Open the platform](https://concordat-ai.vercel.app) · [API reference](https://concordat-ai-api.onrender.com/docs) · [Architecture](docs/SYSTEM_ARCHITECTURE.md)

## Local workforce demo on Windows

This checkout uses a closed workforce directory. The hosted site can run a different revision. Use Docker Desktop, Supabase CLI, Python 3.12, uv and Node. The wrapper stages local migrations in an isolated directory and omits the hosted Render keepalive task. Start in the repository root.

```powershell
uv venv --python 3.12 .venv
uv pip install -r backend/requirements-dev.txt
npm --prefix frontend ci
. ./scripts/workforce-local.ps1 -Start
.venv/Scripts/python -m scripts.bootstrap import sample-data/nixa-employees.csv
.venv/Scripts/python -m scripts.bootstrap commission NB001 NB002
.venv/Scripts/python -m uvicorn backend.app.main:app --port 8000
```

For the Nixa demo with NB-ADM-001 and NB-ADM-002, use a fresh local tenant and substitute the following for the CSV import and commissioning steps. Copy [the sample roster](data/employee_roster.example.json) to the ignored path only if you do not already have a private roster. The importer accepts JSON and CSV.

```powershell
.venv/Scripts/python -m scripts.bootstrap import data/employee_roster.json
.venv/Scripts/python -m scripts.bootstrap commission NB-ADM-001 NB-ADM-002
```

Local Mailpit captures invitations. An unclaimed demo seat expires after 30 minutes. With the local environment loaded, use `.venv/Scripts/python -m scripts.bootstrap renew-expired NB-ADM-001` for the affected ID. The running API worker delivers a replacement to the same local inbox. This cannot reset an activated account. Keep simulated administrators on loopback with separate browser profiles and separate authenticators. One operator controlling both accounts cannot satisfy production separation of duties. Hosted commissioning requires independent custodians, verified HR identities and a verified restore. Keep the demo roster out of deployments and Git.

In another window, prepare the public configuration and start Next.js.

```powershell
. ./scripts/workforce-local.ps1 -Frontend
npm --prefix frontend run dev
```

Open [local Mailpit](http://127.0.0.1:55324) and use separate browser profiles for the two invitations. Click Continue securely, choose a unique passphrase of at least 15 characters, then [sign in](http://localhost:3000/login) with the employee number and enroll an authenticator. Commissioning reserves both seats once. To restart, omit the import and commission steps. Stop the stack with `supabase stop --workdir artifacts-local/workforce`.

In Users, NB001 requests analyst access for NB003. NB002 approves in Pending approvals. Reverse the administrators for manager NB005. Activate each employee through Mailpit. NB004 and NB008 remain available for additional joiners. NB006 has no entitlement and NB007 is terminated. For a new joiner, prepare a CSV with the same header and a new employee ID and unique .example mailbox. Import it through the same offline command. Separate multiple eligible roles with a vertical bar. Repeat imports update the same person. Never recycle employee numbers. A reviewed legacy association uses `scripts.bootstrap --org CODE reconcile EMPLOYEE AUTH_UUID` and still requires independent approval.

## Verification

With the local Supabase stack running and the application servers stopped, run the following from a clean PowerShell window. The integration verifier creates synthetic tenants and uses local Auth, Mailpit, Storage, Postgres, FastAPI and Playwright. It needs Edge and free ports 3187 and 8127. The isolated legacy upgrade uses ports 56320 through 56324.

```powershell
. ./scripts/workforce-local.ps1
.venv/Scripts/python -m pytest -q backend/tests
npm --prefix frontend test
$env:WORKFORCE_BROWSER = '1'
.venv/Scripts/python -m scripts.verify_workforce
.venv/Scripts/python -m scripts.verify_workforce_catalog
.venv/Scripts/python -m scripts.verify_auth_policy
./scripts/verify_legacy_upgrade.ps1
npm --prefix frontend run build
```

Review the [database map](database.md), [permission matrix](docs/ROLE_PERMISSION_MATRIX.md), [verification matrix](docs/WORKFORCE_ACCEPTANCE.md), [demo](docs/DEMO_GUIDE.md) and [hosted cutover and recovery runbook](docs/SECURITY_MODEL.md).

## Connected workflows

To connect a desk's trade capture system, set server-side `OMS_ORGANIZATION_ID` to its organization UUID, `OMS_PROVIDER` to the source name, and `OMS_API_BASE_URL` to its HTTPS endpoint. The adapter requests `GET /trades?offset=0&limit=30` and expects an array of canonical trade records as illustrated in `sample-data`. Set `OMS_API_TOKEN` for bearer authentication. The mock provider generates demonstration trades. Analysts can also import their desk's executions through the blotter.

With `GENAI_ENABLED=true` and a positive daily request cap, discrepancy explanations try Gemini first and OpenRouter's free router second. Both receive only disputed schema field names. Actual values remain in the local evidence summary. The case records which provider supplied its advice.

New exceptions route to an approved desk analyst by open workload. Supabase checks overdue settlement dates hourly. Staff can record outreach sent through their existing channels and log the reply. Configured n8n installations can queue requests for signed delivery. Independent approvals can establish a counterparty alias or a reusable reference within a desk. Every new confirmation still undergoes financial comparison.

## Automatic processing and desk retraining

While the API is running, its worker wakes on upload and checks the persistent queue every 20 seconds. It resumes queued work on service startup. A suspended free Render instance resumes when it receives traffic. The inbox refreshes queued document status automatically.

Each independent approval that resolves a trade refreshes the organization's model using up to 120 distinct approved executions. With five or more, Concordat fits logistic weights on the earliest training trades, validates the candidate against the bundled baseline, and evaluates both on the newest 20 percent (rounded up). The validation trade is separate from the test set. Each stored case records its model version. Under Learning, extraction agreement compares original fields with approved terms, which can include legitimate economic corrections. The end-to-end verifier also measures extraction against known source values on independent synthetic documents.
