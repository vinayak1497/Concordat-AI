# Nixa Bank workforce permissions

Each account has one application role. HR maintains employment and eligible roles through an offline import. A person's designation can differ from their role. The app resolves an employee number in the configured organization. Every business route checks the currently bound profile, employment, organization, verified corporate address, session and verified TOTP factor.

| Operation | Trade Analyst | Operations Manager | Administrator |
|---|---|---|---|
| Read own profile and status | Yes | Yes | Yes |
| Read blotter and matching policy | Own organization | Own organization | Denied |
| Sync, import or enter synthetic trades | Yes | Denied | Denied |
| Upload documents | Yes | Denied | Denied |
| Review cases and generate eligible confirmations | Assigned cases | Organization | Denied |
| Submit corrections and policy changes | Yes | Denied | Denied |
| Decide financial proposals, assign, escalate, reopen | Denied | Independent checker | Denied |
| Reports, learned aliases, model evaluation | Denied | Organization | Denied |
| Search directory and view access exceptions | Denied | Denied | Organization |
| Grant, move, reactivate or reset MFA | Denied | Denied | Two independent administrators |
| Immediate deny-only suspension | Denied | Denied | Another employee |
| Audit | Own trade events | Organization trade events | Organization security events |

Both administrators use the same dashboard. Neither may initiate or review their own entitlement, and neither may check a transaction they initiated. A third eligible administrator requires the same process. A role change replaces the previous role. A user's profile UUID continues to identify historical financial decisions across role changes.

```mermaid
flowchart LR
  HR[Trusted employee] --> M[Admin proposes]
  M --> C{Independent admin}
  C -->|Reject| End[Closed]
  C -->|Approve| Q[Transactional job]
  M -->|Cancel or expire| End
  Q -->|Revalidate| I[Provider invitation]
  I --> P[Accept and set password]
  P --> T[Fresh password and TOTP]
  T --> Active[APPROVED]
  Active -->|Suspend or leave| D[Access denied]
  D -->|Eligible and independently approved| T
```

