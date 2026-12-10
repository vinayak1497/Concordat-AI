from datetime import date
import pytest
from fastapi import HTTPException
from backend.app.finance import normalize, validate_terms, compare, priority, number
from backend.app.oms import FLAGSHIP, EXTERNAL, simulated
from backend.app.linkage import rank, identify
from backend.app.extract import extract, validate_file
from backend.app.security import authorize
from backend.app.workflow import match
from pathlib import Path


@pytest.mark.parametrize("i", range(5))
def test_instruments(i):
    t = normalize(simulated(5 + i))
    assert not validate_terms(t)
    assert all(r["status"] == "MATCHED" for r in compare(t, t))
    for key in set(t) - {"reference"}:
        b = t.copy()
        b.pop(key)
        assert validate_terms(b)


@pytest.mark.parametrize(
    "s", ["NaN", "Infinity", "1e8", "2,33,5", "", None, "-Infinity"]
)
def test_invalid_decimal(s):
    with pytest.raises(ValueError):
        number(s)


def test_variance():
    rows = compare(FLAGSHIP, EXTERNAL)
    assert {r["field"] for r in rows if r["status"] != "MATCHED"} == {
        "forward_rate",
        "sell_amount",
    }
    risk = priority(FLAGSHIP, EXTERNAL, rows, date(2026, 12, 10))
    assert (
        risk["disputed_amount"] == "250000"
        and risk["currency"] == "INR"
        and risk["priority"] == "Critical"
    )


def test_ssi_escalation():
    b = dict(FLAGSHIP, settlement_instruction="OTHER")
    assert priority(FLAGSHIP, b, compare(FLAGSHIP, b))["score"] >= 80


def test_linkage():
    candidates = [dict(id=str(i), terms=simulated(i)) for i in range(30)]
    result = match(dict(terms=EXTERNAL, candidates=candidates))
    assert result["selected"]["id"] == "0" and result["outcome"] == "UNMATCHED"
    assert (
        identify(
            rank(EXTERNAL, candidates + [dict(id="twin", terms=FLAGSHIP)]), 0.95, 0.1
        )
        == "AMBIGUOUS"
    )
    assert identify([], 0.95, 0.1) == "UNRECOGNIZED_TRADE"


@pytest.mark.parametrize(
    "name",
    [
        "forward-confirmation.pdf",
        "confirmation.xlsx",
        "confirmation.eml",
        "forward-confirmation.txt",
        "mt300.swift",
    ],
)
def test_channels(name):
    terms, evidence, provider = extract(name, (Path("sample-data") / name).read_bytes())
    assert not validate_terms(terms) and evidence and provider
    assert all(r["status"] == "MATCHED" for r in compare(EXTERNAL, terms))


def test_chat():
    with pytest.raises(ValueError, match="Non-final"):
        extract("chat.txt", b"Indicative FX Forward buy USD 1000")


def test_xml():
    t, _, _ = extract(
        "trade.xml", b'<Trade><TradId>A</TradId><BuyAmt Ccy="USD">1200</BuyAmt></Trade>'
    )
    assert t == {"reference": "A", "buy_amount": "1200", "buy_currency": "USD"}


def test_signatures():
    with pytest.raises(ValueError):
        validate_file("trade.pdf", b"not a PDF")


@pytest.mark.parametrize("status", ["SUSPENDED", "REJECTED", "PENDING"])
def test_blocked(status):
    with pytest.raises(HTTPException):
        authorize({"status": status, "role": "analyst"}, ["analyst"])


def test_separation():
    with pytest.raises(HTTPException):
        authorize(
            {"status": "APPROVED", "role": "administrator"}, ["operations_manager"]
        )


def test_learning_requires_mapping():
    assert (
        normalize({"counterparty": "Firth markets"})["counterparty"] == "FIRTH MARKETS"
    )
    assert (
        normalize({"counterparty": "Firth markets"}, {"FIRTH MARKETS": "FIRTH BANK"})[
            "counterparty"
        ]
        == "FIRTH BANK"
    )


def test_templates(monkeypatch):
    from backend.app import services

    monkeypatch.setattr(services.settings(), "genai_enabled", False)
    assert (
        services.explain(compare(FLAGSHIP, EXTERNAL), "UNMATCHED")["provider"]
        == "Template"
    )


def test_revised_terms_rechecked():
    candidate = [{"id": "abc", "terms": FLAGSHIP}]
    assert (
        match(dict(candidates=candidate, terms=FLAGSHIP, forced="abc"))["outcome"]
        == "MATCHED"
    )
    assert (
        match(dict(candidates=candidate, terms=EXTERNAL, forced="abc"))["outcome"]
        == "UNMATCHED"
    )
