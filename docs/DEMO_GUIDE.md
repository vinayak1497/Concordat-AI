# FX forward demonstration

1. Use the [workforce demo](../README.md#local-workforce-demo-on-windows) to provision a separate analyst and operations manager through independent administrator sessions.
2. As the analyst, open the trade blotter and sync the simulated OMS. Inspect CITI-FX-1001.
3. Open Confirmation inbox, upload the sample PDF, and wait for its status to change to Processed. The comparison identifies the internal record despite the different external reference.
4. Open the matching workbench. Inspect the forward rate of 85.20 against 85.45 and the INR 250,000 difference. Expand the source evidence and candidate scores.
5. Record a simulated request and reply. Propose the corrected rate of 85.20 and sell amount of 85,200,000 with a reason.
6. As the manager, open Approvals, inspect the terms and approve the rematch. Generate the confirmation PDF and check the receipt in the blotter.

Trade analysts can propose a versioned matching policy in Policies. A separate operations manager decides whether to activate it. A case records the policy used for that matching run.
