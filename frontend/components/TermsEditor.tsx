"use client";
import { label } from "./Workbench";
const instruments: Record<string, string> = {
  "FX Forward":
    "buy_currency sell_currency buy_amount sell_amount forward_rate",
  "FX Spot": "buy_currency sell_currency buy_amount sell_amount spot_rate",
  "FX Swap":
    "near_buy_currency near_sell_currency near_buy_amount near_sell_amount near_rate near_date far_buy_currency far_sell_currency far_buy_amount far_sell_amount far_rate far_date",
  "Interest Rate Swap":
    "notional currency effective_date maturity_date fixed_rate floating_benchmark direction payment_frequency day_count",
  "Cash Equities": "security_id side quantity price currency",
};
export function TermsEditor({
  value,
  onChange,
}: {
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const inst = value.instrument || "";
  const fields = [
    "reference",
    "counterparty",
    "trade_date",
    "settlement_date",
    "settlement_instruction",
    ...(instruments[inst] || "").split(" ").filter(Boolean),
  ];
  return (
    <div className="stack">
      <label>
        Instrument
        <select
          value={inst}
          onChange={(e) =>
            onChange({
              ...Object.fromEntries(
                fields
                  .slice(0, 5)
                  .filter((k) => value[k])
                  .map((k) => [k, value[k]]),
              ),
              instrument: e.target.value,
            })
          }
        >
          <option value="">Select instrument</option>
          {Object.keys(instruments).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <div className="formpair">
        {fields.map((k) => (
          <label key={k}>
            {label(k)}
            <input
              type={k.endsWith("_date") ? "date" : "text"}
              value={value[k] || ""}
              maxLength={240}
              onChange={(e) => onChange({ ...value, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
