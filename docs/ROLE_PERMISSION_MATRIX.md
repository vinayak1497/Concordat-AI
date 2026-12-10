# Role permissions

| Operation | Analyst | Operations manager | Administrator |
|---|---|---|---|
| Read own profile and status | Yes | Yes | Yes |
| Read department blotter | Yes | Yes | |
| Sync, import or enter synthetic trades | Yes | | |
| Upload documents and drain desk queue | Yes | | |
| Review assigned cases | Yes | Entire desk | |
| Propose revised terms | Assigned cases | | |
| Assign, escalate, reopen and decide approvals | | Yes | |
| Generate eligible confirmation | Assigned cases | Entire desk | |
| Review registrations and assign roles | | | Own organization |
| Review integrations and learning configuration | | | Yes |
| Read event history | Own actions | Desk | Desk |

Every operational endpoint requires an approved profile. The organization's identifier comes from trusted profile data. A manager cannot approve their own proposal even after a role change.

```mermaid
flowchart LR
 A[Register] --> B[Verify email]
 B --> C[Sign in]
 C --> D{Approved profile?}
 D -->|Pending| E[Await administrator]
 D -->|Approved| F[Role-specific desk]
 D -->|Rejected or suspended| G[Access blocked]
```

