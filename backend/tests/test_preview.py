from pathlib import Path

from backend.app.preview import preview

SAMPLES = Path("sample-data")


def test_email_preview_exposes_headers_and_body():
    result = preview("confirmation.eml", (SAMPLES / "confirmation.eml").read_bytes())
    assert result["kind"] == "email"
    assert result["email"]["Subject"] == "Synthetic confirmation"
    assert result["email"]["From"] == "desk@example.invalid"
    assert "HSBC-FX-8902" in result["text"]
    assert result["attachments"] == []


def test_html_email_is_rendered_as_text_without_scripts():
    data = (
        b"From: desk@example.invalid\n"
        b"To: ops@example.invalid\n"
        b"Subject: HTML confirmation\n"
        b"Content-Type: text/html; charset=utf-8\n"
        b"MIME-Version: 1.0\n\n"
        b"<p>Reference: HSBC-FX-8902</p><script>alert('x')</script>"
    )
    result = preview("confirmation.eml", data)
    assert result["kind"] == "email"
    assert "Reference: HSBC-FX-8902" in result["text"]
    assert "alert" not in result["text"]


def test_spreadsheet_preview_returns_a_table():
    result = preview("confirmation.xlsx", (SAMPLES / "confirmation.xlsx").read_bytes())
    assert result["kind"] == "table"
    assert result["columns"]
    assert result["rows"]


def test_csv_preview_preserves_columns_and_rows():
    result = preview(
        "allocation.csv",
        b"instrument,counterparty,buy_amount\nFX Forward,ACME,100\n",
    )
    assert result["kind"] == "table"
    assert result["columns"] == ["instrument", "counterparty", "buy_amount"]
    assert result["rows"] == [["FX Forward", "ACME", "100"]]


def test_json_preview_is_formatted():
    result = preview("execution.json", b'{"reference":"X","amount":1}')
    assert result["kind"] == "text"
    assert '"reference": "X"' in result["text"]


def test_plain_structured_and_swift_previews_are_text():
    for name in ("mt300.swift", "forward-confirmation.txt"):
        result = preview(name, (SAMPLES / name).read_bytes())
        assert result["kind"] == "text"
        assert result["text"]


def test_pdf_and_image_use_url_previews():
    assert preview("confirmation.pdf", b"")["kind"] == "pdf"
    assert preview("confirmation.png", b"")["kind"] == "image"
