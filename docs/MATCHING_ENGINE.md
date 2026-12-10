# Identification and financial validation

```mermaid
flowchart LR
 Input[Normalized external record] --> Retrieve[Indexed candidates, at most 64]
 Retrieve --> LR[Logistic score]
 LR --> Gate{Score and margin}
 Gate -->|Low or tied| Review[Unrecognized or ambiguous]
 Gate -->|Identified| Compare[Compare required terms]
 Compare -->|Any break| Exception
 Compare -->|All valid| Matched
```

The ranking model uses reference agreement, instrument and counterparty similarity, asset, date proximity, economic size and rate proximity. Retrieval uses reference or execution date or counterparty/instrument. A different external reference is permitted. Desk configuration applies a score floor and minimum top-two margin. The workbench exposes alternatives, field values, applied rule, discrepancies, evidence and identification similarity.

Administrators propose changes to the minimum score, candidate margin, FX rate tolerance and named counterparty risk values. A manager reviews the proposal against its base version. Accepted policies apply on the next matching or rematching run and are recorded in its result. The FX tolerance applies only to rate fields. Required currencies, principal amounts, settlement instructions and arithmetic checks remain independent.

All mandatory terms are checked independently using exact canonical values. Rule v1 has zero financial tolerance. FX and equity disputed amounts come from deterministic calculations. A currency mismatch or unsupported derivative exposure is unquantified. The demo risk policy weights impact and urgency at 35% each, counterparty and severity at 15% each. INR differences reach 100 impact points at 250,000. Other currency/unknown impacts use a neutral 50. Counterparty defaults to 50. Settlement within one day scores 100, within three days 70, otherwise 25. SSI breaks force at least critical priority. This policy is illustrative.

