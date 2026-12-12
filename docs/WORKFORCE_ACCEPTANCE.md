# Workforce acceptance matrix

This is a local validation record for fictional employees. Run the [repository verification commands](../README.md#verification). Every numbered requirement from the brief appears below. Pass applies to the described local scenario only. Partial and blocked entries are release gates. No production assessment is implied.

| Reference | Executable evidence |
|---|---|
| W | [verify_workforce.run](../scripts/verify_workforce.py) including onboard, provision, recovery, reactivation and termination |
| A | [verify_access_controls.verify](../scripts/verify_access_controls.py) |
| F | [verify_live.verify_trades](../scripts/verify_live.py) invoked by W against the local API |
| L | [Legacy upgrade fixture](../scripts/verify_legacy_upgrade.ps1) |
| U | [Employee sign-in and trade workflow in Playwright](../frontend/tests/browser/operations.spec.ts) |
| P | [Public routes and mobile redirects](../frontend/tests/browser/public.spec.ts) |
| D | [Catalog inventory](../scripts/workforce_preflight.sql) and [rollback-only checks](../scripts/verify_workforce_catalog.py) |
| H | [Direct local provider and throttling checks](../scripts/verify_auth_policy.py) |
| B | Backend pytest suite and frontend Vitest suite |

| ID | Result | Evidence and limits |
|---|---|---|
| 1 | Pass | P, W and build route list. No registration page or public provisioning endpoint |
| 2 | Pass | W and H reject email, anonymous and OTP account creation. Phone and unused providers are disabled locally |
| 3 | Pass | W accepts local Admin API invitations with global signup disabled |
| 4 | Pass | L places an approved legacy identity in quarantine. W requires an employee link for business access |
| 5 | Partial | L preserves a legacy profile UUID and event. Test reconciliation against a restored financial dataset before cutover |
| 6 | Pass | Source and local client bundle review. Separate random credentials generated in memory for each account |
| 7 | Pass | Fresh local startup, ordered migrations, D and L |
| 8 | Pass | W imports HR records, then provisions by existing surrogate ID |
| 9 | Pass | A denies nonexistent, ineligible and terminated employees |
| 10 | Pass | A checks conflicting submissions. D tests duplicate employee numbers, mailboxes and profile bindings |
| 11 | Pass | D verifies client roles lack table and schema privileges |
| 12 | Pass | A denies roles outside eligibility |
| 13 | Pass | W provisions separate organizations with overlapping employee numbers and distinct mailboxes |
| 14, 15 | Pass | W provisions analyst and manager with reversed maker and checker |
| 16, 17 | Pass | W, A reject self-review and self-targeting. Direct client writes have no grants |
| 18, 19 | Pass | W and A reject financial users and an independent second-tenant administrator |
| 20 | Pass | A tests rejection and cancellation. D expires a past-due fixture and verifies no job exists |
| 21 | Pass | A races two reviewers. W rejects replay. A changes HR between submission and review. Payload edits require a new request |
| 22 | Pass | D verifies denied direct client mutation |
| 23 | Pass | W simulates provider failure, checks access remains denied, then retries and verifies the resulting invitation |
| 24 | Pass | A changes HR before review and terminates before execution |
| 25 | Partial | A verifies two bootstrap seats. Exercise a dual-custodian quorum repair in staging |
| 26 | Pass | U accepts an invitation through password creation and QR enrollment, then verifies sign-in across all three roles with TOTP |
| 27 | Pass | W and H exercise generic denials and throttling. Recheck through the hosted proxy before rollout |
| 28 | Pass | L and W enforce mapped identity, accepted invite, employment and active profile |
| 29 | Pass | W ages the invitation in disposable Auth and checks expiry, resend, supersession and single consumption |
| 30 | Pass | W denies pending accounts at AAL1 |
| 31 | Pass | H verifies the free Pwned Passwords check, outage denial and provider length limits. App sessions require a screening record. Native provider writes remain outside the app control |
| 32 | Pass | U and IAM request contracts expose no permanent password control to admins |
| 33 | Pass | W refuses repeated OTP challenge, AAL1 workspace access and direct browser access to application records |
| 34 | Pass | W verifies local recovery delivery, mandatory bound TOTP, password replacement and old credential denial |
| 35 | Pass | A uses independent recovery, verifies removal of binding and denial of stale AAL2 |
| 36 | Pass | D verifies that a changed Auth email quarantines the profile and removes administrator authority |
| 37 | Partial | P handles expired callbacks. Verify production HTTPS, callback origin, cookie policy, CSP and log redaction |
| 38 | Pass | W checks provider logout and cutoff after refresh. Administrative changes require recent TOTP |
| 39, 40 | Pass | W, F and A exercise role denial on IAM, trades, decisions and policy endpoints |
| 41 | Pass | A promotes the maker to manager, signs in again with TOTP and verifies self-approval of the pending policy is forbidden |
| 42 | Pass | D checks all private table and function grants. W checks client REST and own-tenant API access |
| 43 | Pass | A and D cover cross-tenant documents, case references, approvals, receipt, outbox, aliases, events and rule constraints |
| 44 | Pass | D rejects a correctly shaped object key bearing another tenant prefix and cross-tenant document links. W verifies private storage |
| 45 | Pass | D includes usage, webhook receipts, provisioning and provider jobs |
| 46 | Pass | W verifies denied client listing. F exercises authorized source and generated PDF retrieval. D reports private buckets and no relevant publications |
| 47 | Pass | D verifies private schema, table, view and function grants |
| 48 | Pass | W runs [signed delivery](../scripts/verify_delivery.py) against a simulated adapter, verifies retry with an unchanged idempotency key, rejects unsigned replies and deduplicates replay |
| 49 | Pass | W and A exercise joining, eligibility loss, role change, termination and rehire |
| 50, 51 | Pass | W checks immediate suspension, old access and refresh denial, then fresh password and TOTP |
| 52 | Pass | A verifies reassignment eligibility and the return of a stale proposal without approval |
| 53, 54, 55 | Partial | A and D verify immutable events and persisted denials. H links an API denial to its credential-free record via the response request ID. Hosted log sampling and retention remain open |
| 56 | Pass | U exercises role-specific navigation. A and F independently verify API access |
| 57 | Pass | B, F, U and W exercise ingestion, extraction, matching, review, generated documents, receipts, simulated delivery and retraining on local fixtures |

The local run passed 48 backend tests, 2 frontend unit tests, 7 Playwright tests, the Next.js production build and TypeScript check. The legacy upgrade and local integration scripts completed successfully. A scan of 33 client assets found neither the local service key nor the database URL.

The synthetic regression includes seven independently approved records, two held-out matching trades and a separate 100-trade benchmark. These measure deterministic fixtures only. The two held-out source documents each reproduced 11 of 11 source fields. The historical comparison measured 18 of 20 fields agreeing with approved terms, which include corrections. Both held-out trades matched their intended executions. The independent benchmark reproduced 1,320 fields and identified 100 executions correctly.
