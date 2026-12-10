# Governed workflows

```mermaid
flowchart LR
 Queue --> Extract[Format adapter]
 Extract --> Match[Rank and compare]
 Match --> Risk[Calculate priority]
 Risk --> Investigate[Template or constrained Gemini]
 Investigate --> Route[Create case and assign uploader]
 Route --> Review[Human review]
 Review --> Learn[Explicitly approved alias]
```

The bounded LangGraph contains identification/validation, risk and investigation nodes. Intake and resolution are deterministic application workflows. Gemini receives a controlled list of discrepant schema field names. Its structured response can provide a possible cause and verification step. It has no financial write tool. The original evidence and calculations stay in the application.

```mermaid
stateDiagram-v2
 [*] --> ASSIGNED
 ASSIGNED --> AWAITING_COUNTERPARTY
 AWAITING_COUNTERPARTY --> UNDER_INVESTIGATION
 UNDER_INVESTIGATION --> PENDING_APPROVAL
 ASSIGNED --> PENDING_APPROVAL
 PENDING_APPROVAL --> UNDER_INVESTIGATION: returned or remaining break
 PENDING_APPROVAL --> RESOLVED: approved and matched
 RESOLVED --> UNDER_INVESTIGATION: manager reopens
```

```mermaid
sequenceDiagram
 participant A as Analyst
 participant P as API
 participant M as Manager
 A->>P: Proposed terms, candidate and reason
 P->>P: Lock case, save current revision
 M->>P: Review evidence and decide
 P->>P: Verify independent checker and revision
 P->>P: Rematch every mandatory term
 P-->>M: Resolved or further investigation
```

Outreach and responses are simulated by default. Configuring n8n enables a transactional outbox. A manager can drain one item via the delivery endpoint. Failed deliveries retry up to three times. The receiving workflow must deduplicate the idempotency key. The included n8n example is an inactive receiver stub. Before connecting external delivery, validate the HMAC over timestamp, dot and raw request bytes. The inbound reply endpoint requires its own secret, a fresh timestamp and a known outbound message. Duplicate event identifiers are idempotent.

