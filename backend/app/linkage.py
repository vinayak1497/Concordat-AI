import json
import math
from datetime import date
from functools import lru_cache
from pathlib import Path
from rapidfuzz.fuzz import ratio
from .finance import number

FEATURES = [
    "reference",
    "instrument",
    "counterparty",
    "asset",
    "date",
    "settlement",
    "size",
    "price",
]


def features(a, b):
    def sim(field):
        x, y = a.get(field), b.get(field)
        return ratio(x, y) / 100 if x and y else 0.0

    def numeric(*fields):
        for k in fields:
            if a.get(k) and b.get(k):
                x, y = number(a[k]), number(b[k])
                return float(max(0, 1 - abs(x - y) / max(abs(x), abs(y), 1)))
        return 0.0

    def days(field):
        if not a.get(field) or not b.get(field):
            return 0.0
        return 1 / (
            1 + abs((date.fromisoformat(a[field]) - date.fromisoformat(b[field])).days)
        )

    asset = next(
        (
            k
            for k in ("security_id", "buy_currency", "near_buy_currency", "currency")
            if a.get(k)
        ),
        "currency",
    )
    return [
        float(bool(a.get("reference")) and a["reference"] == b.get("reference")),
        sim("instrument"),
        sim("counterparty"),
        sim(asset),
        days("trade_date"),
        days("settlement_date"),
        numeric("buy_amount", "near_buy_amount", "quantity", "notional"),
        numeric("forward_rate", "spot_rate", "price", "fixed_rate", "near_rate"),
    ]


@lru_cache
def model():
    return json.loads((Path(__file__).parent / "model.json").read_text())


def rank(trade, candidates, weights=None):
    m = weights or model()
    ranked = []
    for c in candidates:
        row = features(trade, c["terms"])
        z = m["intercept"] + sum(w * x for w, x in zip(m["coefficients"], row))
        ranked.append(
            {
                "id": str(c["id"]),
                "reference": c["terms"]["reference"],
                "score": round(1 / (1 + math.exp(-z)), 6),
            }
        )
    return sorted(ranked, key=lambda c: -c["score"])


def identify(ranked, floor, margin):
    if not ranked or ranked[0]["score"] < floor:
        return "UNRECOGNIZED_TRADE"
    if len(ranked) > 1 and ranked[0]["score"] - ranked[1]["score"] < margin:
        return "AMBIGUOUS"
    return "IDENTIFIED"
