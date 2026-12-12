# Workforce database and migration map

The baseline lives in `supabase/migrations/20261210*` and `20261211*`. The existing private PostgreSQL schema is `concordat`. FastAPI uses SQLAlchemy and psycopg with bound parameters. No generated client types are required. Browser roles have no schema usage or table, view or function grants. New private tables have RLS with no client policies. Only Supabase Auth manages credentials.

| Migration | Changes |
|---|---|
| 20261212000100_workforce | Retires the registration trigger, archives role and status, quarantines all existing profiles, adds directory, access requests, jobs, bootstrap seats, security events, organization codes, lifecycle triggers and a security-invoker viable admin view |
| 20261212000200_workforce_tenants | Creates the Nixa queue. Derives org for approvals, document links and OMS receipts and enforces same-tenant composite foreign keys across financial relationships |
| 20261212000300_workforce_onboarding | Adds explicit invitation acceptance timestamp, resumable factor recovery, correlation identifiers, storage key checks and operational indexes |
| 20261212000400_workforce_lifecycle | Records provider disablement attempts, actor roles, role/status changes and immutable financial review payloads |
| 20261212000500_workforce_authority | Freezes access generations on new financial and IAM submissions. Pre-existing pending financial proposals require return and reissue |
| 20261212000600_screened_sessions | Binds a screened password login to a specific Auth session and profile. Session deletion cascades to the screening record |

## Authority and historical data

- `organizations.id` stays stable. The new fictional tenant has code NIXA. Assign a reviewed unique code to any existing tenant before onboarding. Historical tenants retain their original IDs.
- `employee_directory.id` is immutable. Unique keys cover organization and normalized employee number, organization and surrogate ID, and global normalized corporate email. HR updates increment a version and cancel pending target requests. Changes that remove eligibility suspend the profile. Termination revokes access. Mismatched email places the profile in quarantine.
- `profiles.id = auth.users.id` remains the historical actor. The employee link is unique and tenant constrained. Display copies come from the directory. Legacy `requested_role` is nullable and unused for access. `legacy_access` retains the previous ID, org, role, requested role and status. Previous PENDING, APPROVED, REJECTED and SUSPENDED rows become QUARANTINED until individually reconciled. No employee record is inferred from metadata.
- New access moves through PENDING_ACTIVATION to APPROVED. SUSPENDED, REVOKED and QUARANTINED deny business calls. A cutoff checks provider session creation time, including after refresh. The bound factor ID references the provider by value so removal cannot delete historical profiles.
- `access_requests` keeps a frozen payload, maker, checker, reason, decision, employee version and profile version. One pending request per employee is allowed. A transaction locks the organization and target and enqueues an approved request exactly once. Jobs use a unique request or one immutable bootstrap seat. The provisioning worker claims with SKIP LOCKED and rechecks eligibility and reviewer authority. Delay between approval and execution is observable.
- The invitation trigger requires an Auth-side invitation event, a fresh provider identity, matching directory email and an in-flight job. The metadata value only correlates the provider operation. Existing users found by address enter reconciliation. Standalone provider confirmation never marks the app invitation accepted.
- `events` preserves financial history. `security_events` is an independent append-only application audit. `auth_disablement` tracks provider ban state separately from grants. `usage`, `webhook_receipts`, models, queues and outboxes remain backend resources. Shared usage has no invented tenant allocation.
- Financial cases derive scope from documents, trades and assigned profiles. Composite keys constrain both sides of source links, aliases, decisions and receipts. Inputs for storage paths come from the tenant UUID and a computed SHA-256 digest. Generated PDFs use the scoped case ID and revision.

Use the [cutover and incident runbook](docs/SECURITY_MODEL.md) before considering a hosted migration.
