"""Render a safe, read-only preview of an archived external confirmation."""

import csv
import io
import json
from email import policy
from email.parser import BytesParser
from html.parser import HTMLParser
from pathlib import Path

from .extract import TYPES

MAX_TEXT = 60_000
MAX_ROWS = 100
MAX_COLUMNS = 60
MAX_CELL = 500


def _clip(value, limit=MAX_TEXT):
    text = str(value or "")
    return text if len(text) <= limit else text[:limit] + "\n… preview truncated"


class _HTMLText(HTMLParser):
    """Small dependency-free HTML-to-text renderer for email bodies."""

    BLOCK = {
        "address", "article", "blockquote", "div", "dl", "dt", "dd", "fieldset",
        "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5",
        "h6", "header", "hr", "li", "main", "nav", "ol", "p", "pre", "section",
        "table", "tbody", "td", "tfoot", "th", "thead", "tr", "ul",
    }

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.hidden += 1
        elif tag == "br":
            self.parts.append("\n")
        elif tag in self.BLOCK:
            self.parts.append("\n")
        elif tag in {"td", "th"}:
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if tag in {"script", "style"} and self.hidden:
            self.hidden -= 1
        elif tag in self.BLOCK:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)

    def text(self):
        lines = [" ".join(line.split()) for line in "".join(self.parts).splitlines()]
        return "\n".join(line for line in lines if line).strip()


def _html_text(value):
    parser = _HTMLText()
    parser.feed(value or "")
    return parser.text()


def _table(columns, rows):
    labels = [str(column) if column is not None else "" for column in columns]
    seen = {}
    unique = []
    for index, label in enumerate(labels):
        name = label.strip() or f"Column {index + 1}"
        if name in seen:
            seen[name] += 1
            name = f"{name} ({seen[name]})"
        else:
            seen[name] = 1
        unique.append(name)
    body = []
    for row in rows:
        values = []
        for value in list(row)[:MAX_COLUMNS]:
            if hasattr(value, "isoformat"):
                value = value.isoformat()
            values.append(_clip(value, MAX_CELL))
        while len(values) < len(unique):
            values.append("")
        body.append(values)
    return {
        "kind": "table",
        "columns": unique[:MAX_COLUMNS],
        "rows": body,
        "truncated": len(body) >= MAX_ROWS or len(unique) > MAX_COLUMNS,
    }


def _email(headers, body, attachments):
    return {
        "kind": "email",
        "email": headers,
        "text": _clip(body),
        "attachments": attachments,
    }


def _eml(data):
    message = BytesParser(policy=policy.default).parsebytes(data)
    part = message.get_body(preferencelist=("plain", "html"))
    if part is None:
        body = ""
    elif part.get_content_subtype() == "html":
        body = _html_text(part.get_content())
    else:
        body = part.get_content()
    headers = {
        "From": str(message.get("From", "")),
        "To": str(message.get("To", "")),
        "Subject": str(message.get("Subject", "")),
        "Date": str(message.get("Date", "")),
    }
    attachments = [
        attachment.get_filename() or "attachment"
        for attachment in message.iter_attachments()
    ]
    return _email(headers, body, attachments)


def _msg(data):
    import extract_msg

    with extract_msg.Message(io.BytesIO(data)) as message:
        body = message.body or ""
        headers = {
            "From": str(message.sender or ""),
            "To": str(message.to or ""),
            "Subject": str(message.subject or ""),
            "Date": str(message.date or ""),
        }
        attachments = [
            attachment.longFilename or attachment.shortFilename or "attachment"
            for attachment in message.attachments
        ]
    return _email(headers, body, attachments)


def _csv(data):
    matrix = csv.reader(io.StringIO(data.decode("utf-8-sig")))
    columns = next(matrix, [])
    rows = []
    for row in matrix:
        if any(value not in (None, "") for value in row):
            rows.append(row)
        if len(rows) >= MAX_ROWS:
            break
    return _table(columns, rows)


def _xlsx(data):
    import openpyxl

    book = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    try:
        sheet = book.active
        matrix = sheet.iter_rows(values_only=True)
        columns = next(matrix, [])
        rows = []
        for row in matrix:
            if any(value not in (None, "") for value in row):
                rows.append(row)
            if len(rows) >= MAX_ROWS:
                break
        result = _table(columns, rows)
        result["sheet"] = sheet.title
        return result
    finally:
        book.close()


def _json(data):
    text = data.decode("utf-8-sig")
    try:
        text = json.dumps(json.loads(text), indent=2, ensure_ascii=False)
    except ValueError:
        pass
    return {"kind": "text", "text": _clip(text), "language": "json"}


def preview(name, data):
    """Return an inline-safe representation without executing or rendering source markup."""
    extension = Path(name).suffix.lower()
    media_type = TYPES.get(extension, "application/octet-stream")
    base = {"name": str(name), "media_type": media_type}
    if extension == ".pdf":
        return {**base, "kind": "pdf"}
    if extension in (".png", ".jpg", ".jpeg"):
        return {**base, "kind": "image"}
    if extension == ".csv":
        return {**base, **_csv(data)}
    if extension == ".xlsx":
        return {**base, **_xlsx(data)}
    if extension == ".eml":
        return {**base, **_eml(data)}
    if extension == ".msg":
        return {**base, **_msg(data)}
    if extension == ".json":
        return {**base, **_json(data)}
    return {
        **base,
        "kind": "text",
        "text": _clip(data.decode("utf-8-sig", errors="replace")),
    }
