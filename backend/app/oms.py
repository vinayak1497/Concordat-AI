"""Deterministic synthetic OMS. The application imports snapshots by reference."""

from datetime import date, timedelta
from decimal import Decimal
import httpx
from .settings import settings


def snapshot(offset, count, org):
    cfg=settings()
    if not cfg.oms_api_base_url:
        if cfg.oms_provider.lower() not in ("simulated", "mock"):
            raise ValueError("Configure the trade capture feed before synchronizing")
        return "Simulated OMS", [simulated(i) for i in range(offset, offset+count)]
    if not cfg.oms_organization_id or str(org) != cfg.oms_organization_id:
        raise ValueError("No trade capture feed configured for this desk")
    if not cfg.oms_api_base_url.startswith("https://"):
        raise ValueError("The configured trade capture endpoint requires HTTPS")
    token=cfg.oms_api_token.get_secret_value()
    try:
        response=httpx.get(cfg.oms_api_base_url.rstrip("/")+"/trades",params={"offset":offset,"limit":count},headers={"Authorization":"Bearer "+token} if token else {},timeout=10)
        response.raise_for_status()
        values=response.json()
    except httpx.HTTPError:
        raise ValueError("Trade capture system unavailable") from None
    if not isinstance(values,list) or len(values)>count or any(not isinstance(t,dict) for t in values):
        raise ValueError("Trade capture system returned an invalid snapshot")
    return cfg.oms_provider.upper()+" feed",values

FLAGSHIP = dict(
    reference="CITI-FX-1001",
    instrument="FX Forward",
    counterparty="HSBC",
    trade_date="2026-12-09",
    settlement_date="2026-12-11",
    settlement_instruction="SSI-USDINR-01",
    buy_currency="USD",
    sell_currency="INR",
    buy_amount="1000000",
    forward_rate="85.20",
    sell_amount="85200000",
)
EXTERNAL = dict(
    FLAGSHIP, reference="HSBC-FX-8902", forward_rate="85.45", sell_amount="85450000"
)


def simulated(i):
    if i == 0:
        return FLAGSHIP.copy()
    inst = ["Cash Equities", "FX Forward", "FX Spot", "FX Swap", "Interest Rate Swap"][
        i % 5
    ]
    d = date(2026, 1, 2) + timedelta(days=(i * 17) % 350)
    t = dict(
        reference=f"OMS-{i:07}",
        instrument=inst,
        counterparty=[
            "ALDER BANK",
            "NORTH QUAY",
            "KITE MARKETS",
            "MERIDIAN BANK",
            "CEDAR CAPITAL",
            "FIRTH BANK",
            "WILLOW MARKETS",
        ][i % 7],
        trade_date=str(d),
        settlement_date=str(d + timedelta(days=2 + i % 23)),
        settlement_instruction=f"SSI-{i % 7:02}",
    )
    amt = 10000 + (i * 7919) % 3000000
    rate = Decimal(8100 + i % 500) / 100
    if inst in ("FX Forward", "FX Spot"):
        t.update(
            buy_currency="USD",
            sell_currency="INR",
            buy_amount=str(amt),
            sell_amount=str(amt * rate),
        )
        t["forward_rate" if inst == "FX Forward" else "spot_rate"] = str(rate)
    elif inst == "FX Swap":
        for leg, r in (("near", rate), ("far", rate + Decimal(".35"))):
            buy, sell = ("USD", "INR") if leg == "near" else ("INR", "USD")
            if leg == "far":
                r = Decimal("0.012")
            t.update(
                {
                    leg + "_buy_currency": buy,
                    leg + "_sell_currency": sell,
                    leg + "_buy_amount": str(amt),
                    leg + "_sell_amount": str(amt * r),
                    leg + "_rate": str(r),
                    leg + "_date": t["settlement_date"]
                    if leg == "near"
                    else str(d + timedelta(days=180)),
                }
            )
    elif inst == "Cash Equities":
        t.update(
            side="BUY",
            security_id=f"DEMO-{i % 31:02}",
            quantity=str(amt // 100),
            price=str(rate),
            currency="INR",
        )
    else:
        t.update(
            notional=str(amt),
            currency="USD",
            effective_date=t["settlement_date"],
            maturity_date=str(d + timedelta(days=730)),
            fixed_rate="0.042",
            floating_benchmark="SOFR",
            direction="PAY FIXED",
            payment_frequency="QUARTERLY",
            day_count="ACT/360",
        )
    return t
