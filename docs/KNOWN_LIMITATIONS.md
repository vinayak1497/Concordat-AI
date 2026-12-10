# Known limitations

- Extraction supports the documented layouts, message subsets and date formats. Broad unstructured extraction accuracy and MSG coverage have not been benchmarked against an independent corpus.
- The matching benchmark uses synthetic candidate groups. Production false-match risk, time savings and service capacity are unmeasured.
- Risk uses demonstration scales. Disputed cash amounts are calculated for the supported FX principals and equity consideration. Derivative mark-to-market exposure requires a valuation service.
- Queues drain on demand. Deadline-driven reminders and continuous SLA enforcement require scheduling. Optional n8n delivery requires a configured and verified receiver.
- Model retraining is offline. A reviewed alias can affect subsequent extraction, while a classifier release currently goes through code review and deployment. An analyst-selected candidate does not automatically enter an offline training set.
- The source adapter simulates an OMS. Institutional connectivity, automatic amendment reconciliation, advanced reports and bank-specific controls remain integration work.
- Authentication and workflow checks have POC coverage. The application has not undergone independent certification or production security and load testing.
