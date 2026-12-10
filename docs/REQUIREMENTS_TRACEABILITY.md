# Virtusa requirements

| Requirement | Implementation and API under /api/v1 | Screen and persistent data | Verification |
|---|---|---|---|
| UC-01 Extract terms | extract.py and intake.py, POST /documents and /queue/drain | Confirmation inbox, source viewer, documents and document_links | test_channels, test_xml, test_chat, test_attachments_preserve_pdf |
| UC-02 Identify trades | linkage.py and trained model.json, GET /cases/{id} | Candidate identification, trades and cases.result | test_linkage, ml/evaluation.json |
| UC-03 Detect discrepancies | finance.compare and validate_terms | Financial comparison, cases.result.rows | test_variance and test_instruments |
| UC-04 Explain exceptions | services.explain, structured Gemini option and template fallback | Investigation, cases.result.advice | test_templates and test_budget_failure_uses_template. The live demonstration used templates. |
| UC-05 Investigate and route | workflow.graph, cases/actions and assignment | Matching workbench, cases and events | scripts.verify_live |
| UC-06 Prioritize | finance.priority, stored risk factors and score | Matching workbench, cases.result.risk | test_ssi_escalation and test_variance |
| UC-07 Approvals and outreach | cases/actions, propose, decision and confirmation endpoints | Approvals, approvals table, events and oms_receipts | scripts.verify_live and operations.spec.ts |
| UC-08 Reviewed feedback | Explicit manager-approved alias on rematch, learning endpoint | Learning, approvals and aliases | test_learning_requires_mapping and ml/learning-evaluation.json |

Alias reuse is the implemented online learning mechanism. The classifier training script currently uses synthetic labeled pairs. The evaluation records separately what was measured for each mechanism.
