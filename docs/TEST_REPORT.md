# Verification report

On 10 December 2026, release `00884dc` passed the production Next.js build and both GitHub Actions jobs. Local verification passed 36 backend tests and two frontend unit tests.

Two public Playwright tests passed against Vercel, covering the redesigned landing page, login navigation, registration link, mobile layout and unauthenticated admin redirect. A separate browser session signed into the real administrator account, reached `/admin`, loaded protected Users data, and signed out. The dashboard used Switzer and fit a 390-pixel viewport.

The live API integration script verified duplicate document handling, an INR 250,000 mismatch, blocked unauthorized decisions, independent approval, a subsequent rematch, an issued PDF and an OMS receipt. An additional Playwright test passed the analyst-to-manager resolution flow and administrator user listing on the deployed UI. The temporary test accounts were suspended after verification.

ML figures are reported separately in [model evaluation](ML_EVALUATION.md). Synthetic workflow verification does not establish production throughput or institutional document accuracy.
