# Security model

Supabase Auth verifies identity, token signature and expiry through its authenticated user endpoint. Account status, assigned role and desk are fetched server-side on each API request. New app registrations become pending, with requested role stored separately. First-admin activation requires the configured email address, a verified login and an unused bootstrap path. A password is entered only in the Auth flow.

All application tables use RLS with default-deny browser access and revoked client privileges. FastAPI uses a privileged database connection and applies explicit desk, ownership and role checks before reading or mutating resources. Documents use private buckets. Signed object URLs are short-lived. Registration metadata cannot grant an authorized role or select a desk.

Limits apply to request size, pages, expanded workbooks, OCR and cloud budgets. XML parsing uses defusedxml. Audit events and executed snapshots reject update/delete by application workflows. The database owner could alter these controls. Secrets are local or provider-managed. The deployment script forwards an allowlist and excludes bootstrap passwords. The public frontend receives only its API origin, Supabase origin and publishable key.

A public POC needs an independent security review, tenant lifecycle design, malware scanning, policy administration, observability, backups and recovery testing before it handles real financial information.

