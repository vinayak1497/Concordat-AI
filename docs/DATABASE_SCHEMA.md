# Database schema

```mermaid
erDiagram
 ORGANIZATIONS ||--o{ EMPLOYEE_DIRECTORY : employs
 EMPLOYEE_DIRECTORY ||--o| PROFILES : identifies
 EMPLOYEE_DIRECTORY ||--o{ ACCESS_REQUESTS : targets
 ACCESS_REQUESTS ||--o| PROVISIONING_JOBS : authorizes
 ORGANIZATIONS ||--o{ SECURITY_EVENTS : logs
 ORGANIZATIONS ||--o{ PROFILES : scopes
 ORGANIZATIONS ||--o{ TRADES : owns
 PROFILES ||--o{ DOCUMENTS : uploads
 DOCUMENTS ||--o{ DOCUMENT_LINKS : contains
 DOCUMENTS ||--o| CASES : produces
 TRADES ||--o{ CASES : identifies
 CASES ||--o{ APPROVALS : reviews
 APPROVALS ||--o{ ALIASES : authorizes
 TRADES ||--o| OMS_RECEIPTS : confirms
 CASES ||--o{ OUTBOX : communicates
 OUTBOX ||--o{ WEBHOOK_RECEIPTS : acknowledges
 ORGANIZATIONS ||--o{ EVENTS : audits
```

Financial terms are JSONB objects containing normalized decimal strings. The Python financial layer validates them before persistence and uses Decimal for comparisons. Indexed reference, party, instrument and execution date columns support candidate retrieval. A unique org/reference/version tuple protects source snapshots. The database rejects their modification. An org/hash constraint deduplicates uploads. Document links preserve email-to-attachment relationships.

Decision rows identify maker, checker, selected internal trade, proposed terms and case revision. A partial unique index permits one pending proposal per case. Per-desk PGMQ queues hold document IDs. Monthly Azure and daily Gemini budgets use atomic counters. Migration SQL is authoritative for columns, uniqueness, indexes and privileges.

