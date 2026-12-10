"""Canonical fields are expressed from the booking institution's perspective."""

import re
from datetime import date, datetime
from decimal import Decimal, localcontext

COMMON = (
    "instrument counterparty trade_date settlement_date settlement_instruction".split()
)
SCHEMAS = {
    "FX Forward": "buy_currency sell_currency buy_amount sell_amount forward_rate",
    "FX Spot": "buy_currency sell_currency buy_amount sell_amount spot_rate",
    "FX Swap": "near_buy_currency near_sell_currency near_buy_amount near_sell_amount near_rate near_date far_buy_currency far_sell_currency far_buy_amount far_sell_amount far_rate far_date",
    "Interest Rate Swap": "notional currency effective_date maturity_date fixed_rate floating_benchmark direction payment_frequency day_count",
    "Cash Equities": "security_id side quantity price currency",
}
NUMERIC = {"notional", "quantity", "price"} | {
    f
    for fields in SCHEMAS.values()
    for f in fields.split()
    if f.endswith(("_amount", "_rate"))
}
LABELS = {
    "trade_reference": "reference",
    "trade_ref": "reference",
    "trade_id": "reference",
    "external_reference": "reference",
    "value_date": "settlement_date",
    "instrument_type": "instrument",
    "ssi": "settlement_instruction",
    "counterparty_name": "counterparty",
    "isin": "security_id",
}
FIELDS = set(COMMON + ["reference"]) | {
    f for fields in SCHEMAS.values() for f in fields.split()
}


def key(label):
    name = re.sub(r"[^a-z0-9]+", "_", label.lower()).strip("_")
    return LABELS.get(name, name)


def number(value):
    s = str(value).strip().upper()
    factor = {"K": 3, "M": 6, "B": 9}.get(s[-1:], 0)
    if factor:
        s = s[:-1]
    if re.fullmatch(r"[+-]?\d{1,3}(,\d{3})+(\.\d+)?", s):
        s = s.replace(",", "")
    elif re.fullmatch(r"[+-]?\d+,\d{1,2}", s):
        s = s.replace(",", ".")
    if not re.fullmatch(r"[+-]?\d{1,22}(\.\d{1,12})?", s):
        raise ValueError("Invalid decimal")
    with localcontext() as ctx:
        ctx.prec = 48
        return Decimal(s) * (10**factor)


def normalize(values, aliases=None):
    result = {}
    for label, raw in values.items():
        k = key(str(label))
        if k not in FIELDS or raw is None or str(raw).strip() == "":
            continue
        v = str(raw).strip()
        if len(v) > 240:
            raise ValueError(f"Value too long for {k}")
        if k in NUMERIC:
            v = format(number(v), "f")
        elif k.endswith("_date"):
            for fmt in ("%Y-%m-%d", "%Y%m%d", "%d %b %Y", "%d-%b-%Y"):
                try:
                    v = datetime.strptime(v, fmt).date().isoformat()
                    break
                except ValueError:
                    pass
            else:
                raise ValueError(f"Use an unambiguous date for {k}")
        elif k == "instrument":
            v = next((i for i in SCHEMAS if i.casefold() == v.casefold()), v)
        else:
            v = v.upper()
            if k == "counterparty":
                v = (aliases or {}).get(v, v)
            if k == "side":
                v = {"PURCHASE": "BUY", "SALE": "SELL"}.get(v, v)
        if k.endswith("currency") and not re.fullmatch("[A-Z]{3}", v):
            raise ValueError(f"Use a three-letter currency for {k}")
        result[k] = v
    return result


def required(trade):
    return COMMON + SCHEMAS.get(trade.get("instrument"), "").split()


def compare(internal, external, fx_rate_tolerance="0", version=1):
    rows = []
    for field in required(internal):
        a, b = internal.get(field), external.get(field)
        delta = None
        tolerance = Decimal(fx_rate_tolerance) if field in {"near_rate","far_rate","forward_rate","spot_rate"} else Decimal(0)
        if a is None or b is None:
            status = "MISSING"
        elif field in NUMERIC:
            with localcontext() as ctx:
                ctx.prec = 60
                delta = format(number(b) - number(a), "f")
            status = "MATCHED" if abs(Decimal(delta)) <= tolerance else "MISMATCH"
        else:
            status = "MATCHED" if a == b else "MISMATCH"
        rows.append(
            dict(
                field=field,
                internal=a,
                external=b,
                delta=delta,
                status=status,
                rule=(f"Absolute tolerance {tolerance}" if tolerance else "Exact")+f" / v{version}",
                evidence=field,
            )
        )
    return rows


def validate_terms(t):
    if t.get("instrument") not in SCHEMAS:
        return ["Unsupported or missing instrument"]
    issues = [f"Missing {k}" for k in required(t) if not t.get(k)]
    if issues:
        return issues
    if t["settlement_date"] < t["trade_date"]:
        issues.append("Settlement precedes execution")
    for k in NUMERIC.intersection(t):
        if k != "fixed_rate" and number(t[k]) <= 0:
            issues.append(f"{k} must be positive")
    legs = []
    if t["instrument"] in ("FX Forward", "FX Spot"):
        legs = [
            ("", "forward_rate" if t["instrument"] == "FX Forward" else "spot_rate")
        ]
    elif t["instrument"] == "FX Swap":
        legs = [("near_", "near_rate"), ("far_", "far_rate")]
        if t["near_date"] >= t["far_date"]:
            issues.append("Near leg must precede far leg")
    for prefix, rate in legs:
        with localcontext() as ctx:
            ctx.prec = 75
            if number(t[prefix + "buy_amount"]) * number(t[rate]) != number(
                t[prefix + "sell_amount"]
            ):
                issues.append(f"{prefix}sell_amount inconsistent with booked rate")
        if t[prefix + "buy_currency"] == t[prefix + "sell_currency"]:
            issues.append("FX legs require different currencies")
    if t["instrument"] == "Cash Equities" and t["side"] not in ("BUY", "SELL"):
        issues.append("Unknown trade side")
    if t["instrument"] == "Interest Rate Swap" and (
        t["effective_date"] >= t["maturity_date"]
        or t["direction"] not in ("PAY FIXED", "RECEIVE FIXED")
    ):
        issues.append("Invalid swap dates or payer direction")
    return issues


def priority(internal, external, rows, today=None, counterparty_risk=50):
    with localcontext() as ctx:
        ctx.prec = 90
        difference, currency = None, None
        if (
            internal.get("sell_currency")
            and internal.get("sell_currency") == external.get("sell_currency")
            and all(t.get("sell_amount") for t in (internal, external))
        ):
            difference = abs(
                number(external["sell_amount"]) - number(internal["sell_amount"])
            )
            currency = internal["sell_currency"]
        if (
            internal.get("instrument") == "Cash Equities"
            and internal.get("currency") == external.get("currency")
            and all(t.get("quantity") and t.get("price") for t in (internal, external))
        ):
            difference = abs(
                number(external["quantity"]) * number(external["price"])
                - number(internal["quantity"]) * number(internal["price"])
            )
            currency = internal["currency"]
    deadline = internal.get("settlement_date") or external.get("settlement_date")
    days = (
        (date.fromisoformat(deadline) - (today or date.today())).days
        if deadline
        else 0
    )
    impact = (
        min(100, int(difference / 2500))
        if currency == "INR" and difference is not None
        else 50
    )
    if difference is not None and currency != "INR":
        gross = number(internal["sell_amount"]) if internal.get("sell_amount") else number(internal["quantity"])*number(internal["price"])
        if gross > 0:
            impact=min(100,int(10000*difference/gross))
    bad = [r["field"] for r in rows if r["status"] != "MATCHED"]
    factors = dict(
        impact=impact,
        urgency=100 if days <= 1 else 70 if days <= 3 else 25,
        counterparty=counterparty_risk,
        severity=100 if "settlement_instruction" in bad else 80 if bad else 50,
    )
    score = round(
        sum(w * factors[k] for k, w in zip(factors, (0.35, 0.35, 0.15, 0.15)))
    )
    if "settlement_instruction" in bad:
        score = max(score, 80)
    return dict(
        score=score,
        priority="Critical"
        if score >= 80
        else "High"
        if score >= 60
        else "Medium"
        if score >= 35
        else "Low",
        factors=factors,
        disputed_amount=format(difference, "f") if difference is not None else None,
        currency=currency,
    )
