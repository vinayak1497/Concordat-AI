from pydantic import SecretStr
import httpx
import pytest
from backend.app import oms, services
from backend.app.extract import extract
from backend.app.finance import compare
from backend.app.settings import settings


def test_fallback_keeps_customer_values_local(monkeypatch):
    cfg = settings()
    monkeypatch.setattr(cfg, "genai_enabled", True)
    monkeypatch.setattr(cfg, "gemini_api_key", SecretStr(""))
    monkeypatch.setattr(cfg, "openrouter_api_key", SecretStr("test"))
    monkeypatch.setattr(services, "reserve", lambda *args: True)

    def reply(url, **kwargs):
        prompt = kwargs["json"]["messages"][0]["content"]
        assert "sell_amount" in prompt and "85450000" not in prompt and "HSBC" not in prompt
        return httpx.Response(200, request=httpx.Request("POST", url), json={
            "choices": [{"message": {"content": '{"hypothesis":"Possible correction","next_step":"Verify the booking"}'}}]
        })

    monkeypatch.setattr(httpx, "post", reply)
    result = services.explain(compare(oms.FLAGSHIP, oms.EXTERNAL), "UNMATCHED")
    assert result["provider"] == "OpenRouter"
    assert "85450000" in result["facts"]


def test_desk_scoped_trade_feed(monkeypatch):
    cfg = settings()
    monkeypatch.setattr(cfg, "oms_api_base_url", "https://example.invalid")
    monkeypatch.setattr(cfg, "oms_organization_id", "approved-desk")
    with pytest.raises(ValueError, match="No trade capture"):
        oms.snapshot(0, 1, "other-desk")
    monkeypatch.setattr(httpx, "get", lambda url, **kw: httpx.Response(
        200, request=httpx.Request("GET", url), json=[oms.FLAGSHIP]))
    assert oms.snapshot(0, 1, "approved-desk")[1] == [oms.FLAGSHIP]
    monkeypatch.setattr(cfg, "oms_provider", "mock")
    monkeypatch.setattr(cfg, "oms_api_base_url", "")
    assert oms.snapshot(0, 1, "demo")[0] == "Simulated OMS"


def test_unstructured_forward_confirmation():
    terms, evidence, _ = extract("message.txt", b"Agreed an FX Forward with HSBC. We buy USD 1000000 against INR at 85.45 for settlement on 11 Dec 2026.")
    assert (terms["counterparty"], terms["settlement_date"], terms["forward_rate"]) == ("HSBC", "2026-12-11", "85.45")
    assert terms["buy_amount"] == "1000000" and "against INR" in evidence["sell_currency"]["text"]
