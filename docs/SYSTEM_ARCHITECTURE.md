# System architecture

The Vercel application uses Supabase Auth for identity and FastAPI for operational data. FastAPI is a modular monolith on one Render web instance. Each change to a case, approval and its audit event commits in the same PostgreSQL transaction.

```mermaid
flowchart LR
 Browser --> Next[Next.js on Vercel]
 HR[Offline directory import] --> PG
 Browser --> Auth[Supabase Auth]
 API --> Gate[Live HR, role, session and factor checks]
 Gate --> PG
 API --> IAM[Independent access reviews]
 IAM --> Jobs[Transactional provisioning jobs]
 Jobs --> Worker[Identity worker]
 Worker --> Auth
 Auth --> Mail[Local Mailpit or approved SMTP]
 Browser --> API[FastAPI on Render]
 API --> Auth
 API --> PG[(Supabase PostgreSQL)]
 API --> Objects[Private Storage]
 PG --> Q[PGMQ]
 Q --> Agents[Automatic queue processing]
 Agents --> OCR[PDF text / Azure / Tesseract]
 Agents --> ML[Logistic identification]
 ML --> Rules[Decimal validation]
 Rules --> Case[Investigation and approval]
 Case --> PG
```

Authentication, intake, extraction, canonical financial terms, candidate ranking, investigation, automation and reporting are separate modules in `backend/app`. Storage holds original sources and generated PDFs. Processing results, reviewed terms and risk inputs live in the private `concordat` schema. The simulator is a deterministic source adapter. An OMS receipt records an eligible confirmation. No connection to a trading venue is required.

