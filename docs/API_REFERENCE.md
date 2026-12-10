# API reference

The production interactive reference includes request and response schemas at [FastAPI docs](https://concordat-ai-api.onrender.com/docs). Protected requests carry a Supabase access token in the Authorization bearer header.

| Method | Path | Operation |
|---|---|---|
| GET | `/api/v1/team` | Team |
| GET | `/api/v1/reports/{kind}` | Report |
| POST | `/api/v1/automation/deliver` | Deliver |
| POST | `/api/v1/automation/reply` | Receive |
| GET | `/api/v1/integrations` | Integrations |
| GET | `/api/v1/learning` | Learning |
| POST | `/api/v1/learning/{alias}/retire` | Retire |
| GET | `/api/v1/policies` | Policies |
| POST | `/api/v1/policies` | Propose |
| POST | `/api/v1/policies/{id}/review` | Review |
| GET | `/health` | Health |
| GET | `/ready` | Ready |
| GET | `/api/v1/me` | Me |
| GET | `/api/v1/users` | Users |
| PATCH | `/api/v1/users/{id}` | Manage |
| GET | `/api/v1/oms` | Oms |
| POST | `/api/v1/trades/sync` | Sync |
| POST | `/api/v1/trades` | Manual |
| GET | `/api/v1/trades` | Trades |
| POST | `/api/v1/trades/import` | Import Trades |
| GET | `/api/v1/documents` | Documents |
| POST | `/api/v1/documents` | Upload |
| POST | `/api/v1/queue/drain` | Drain |
| GET | `/api/v1/cases` | Cases |
| GET | `/api/v1/cases/{id}` | Detail |
| POST | `/api/v1/cases/{id}/propose` | Propose |
| POST | `/api/v1/cases/{id}/decision` | Decide |
| POST | `/api/v1/cases/{id}/actions` | Act |
| POST | `/api/v1/cases/{id}/confirmation` | Confirmation |
| GET | `/api/v1/audit` | Audit |
| GET | `/api/v1/overview` | Overview |
