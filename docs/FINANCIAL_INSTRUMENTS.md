# Financial instruments

All records carry instrument, counterparty, trade and settlement dates, and an SSI reference. Imports require a stable reference. Source values use the booking institution's perspective. Submitting the other party's perspective as equivalent financial terms creates a discrepancy.

| Instrument | Mandatory economics |
|---|---|
| FX Spot | Buy and sell currencies and amounts, spot rate |
| FX Forward | Buy and sell currencies and amounts, forward rate |
| FX Swap | Separate near and far currencies, amounts, rates and dates |
| Interest Rate Swap | Currency, notional, effective and maturity dates, fixed rate, floating benchmark, payer direction, frequency and day count |
| Cash Equities | Security ID, side, quantity, price and currency |

Each FX leg requires different currencies and exact buy amount × rate = sell amount under the supported quote convention. The swap's near date precedes its far date. IRS supports PAY FIXED and RECEIVE FIXED. Monetary rounding conventions, instrument calendars and derivative valuation require explicit desk policies before institutional use. IRS notional is never reported as a disputed cash flow.

