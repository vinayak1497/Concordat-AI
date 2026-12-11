# Architecture decisions

1. Use a modular monolith and one automatic queue worker per running API instance. A transaction and PostgreSQL advisory lock serialize heavy processing. A failed transaction restores queue visibility. Bounded recoverable failures and archived messages preserve investigations.
2. Use private SQL schema and private Storage. The API owns all operational writes. Supabase Auth verifies access tokens remotely to support the project's actual signing configuration.
3. Keep retrieval, record identification and exact financial comparison separate. A high score cannot change financial results.
4. Export logistic coefficients as JSON. Render can score without loading a serialized Python object or sklearn into its inference path.
5. Store canonical decimal strings in validated JSONB for multi-asset terms. Financial arithmetic uses Python Decimal. The database stores neither binary floating-point prices nor inferred missing terms.
6. Explicit manager approval controls financial changes. The original document and execution record remain available after rematch.
7. Use a single illustrative onboarding desk; additional desks require trusted provisioning. Accounts and fixtures for integration verification are provisioned in isolated QA desks.

The ingestion and exception lifecycle draw on [Xceptor](https://www.xceptor.com/solutions/confirmations), the evidence and human oversight on [Duco](https://du.co/agentic-workspace/), and the extraction boundaries on the [AWS and Jefferies document-processing case study](https://aws.amazon.com/blogs/machine-learning/automate-derivative-confirms-processing-using-aws-ai-services-for-the-capital-markets-industry/). Confirmation and affirmation terminology follows the distinction in [DTCC CTM](https://www.dtcc.com/products-and-services/trade-processing-solutions/ctm).

