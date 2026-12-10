from email.message import EmailMessage
from pathlib import Path
import pytest
from backend.app import automation, services
from backend.app.intake import children
from backend.app.extract import extract
from backend.app.oms import EXTERNAL, FLAGSHIP
from backend.app.finance import compare
from backend.app.settings import settings


def test_signed_callback():
    b = b'{"reply":"verified"}'
    sig = automation.signature("test-fixture", "1000", b)
    assert automation.verify("test-fixture", "1000", b, sig, 1000)
    assert not automation.verify("test-fixture", "1000", b + b"x", sig, 1000)
    assert not automation.verify("test-fixture", "1000", b, sig, 9999)


def test_optional_n8n(monkeypatch):
    monkeypatch.setattr(settings(), "n8n_enabled", False)
    assert not automation.enabled()


def test_attachments_preserve_pdf():
    msg = EmailMessage()
    msg.set_content("See attached confirmation.")
    data = Path("sample-data/forward-confirmation.pdf").read_bytes()
    msg.add_attachment(
        data, maintype="application", subtype="pdf", filename="confirmation.pdf"
    )
    assert children("message.eml", msg.as_bytes()) == [("confirmation.pdf", data)]


def test_budget_failure_uses_template(monkeypatch):
    monkeypatch.setattr(settings(), "genai_enabled", True)
    monkeypatch.setattr(settings(), "gemini_model", "test")
    from pydantic import SecretStr

    monkeypatch.setattr(settings(), "gemini_api_key", SecretStr("fixture"))
    monkeypatch.setattr(services, "reserve", lambda *a: False)
    advice = services.explain(compare(FLAGSHIP, EXTERNAL), "UNMATCHED")
    assert advice["provider"] == "Template" and set(advice["evidence"]) == {
        "sell_amount",
        "forward_rate",
    }


def test_excel_vs_document():
    with pytest.raises(ValueError):
        extract("confirmation.xlsx", b"not a workbook")


def test_health_and_access():
    from fastapi.testclient import TestClient
    from backend.app.main import app

    with TestClient(app) as client:
        assert client.get("/health").is_success
        assert client.get("/api/v1/me").status_code == 401
        assert (
            client.post(
                "/api/v1/documents", headers={"Content-Length": str(100 * 1024 * 1024)}
            ).status_code
            == 413
        )
