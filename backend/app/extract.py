import csv, io, json, re, zipfile
from datetime import datetime, timezone
from email import policy
from email.parser import BytesParser
from pathlib import Path
from functools import lru_cache
from .finance import key, FIELDS, normalize
from .settings import settings
from .db import reserve

TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".eml": "message/rfc822",
    ".msg": "application/vnd.ms-outlook",
    ".mt": "text/plain",
    ".swift": "text/plain",
    ".xml": "application/xml",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".csv": "text/csv",
    ".txt": "text/plain",
    ".json": "application/json",
}


def validate_file(name, data):
    ext = Path(name).suffix.lower()
    if ext not in TYPES or not data or len(data) > settings().max_upload_mb * 1024**2:
        raise ValueError("Unsupported file type, empty file or upload limit exceeded")
    sig = {
        ".pdf": b"%PDF-",
        ".png": b"\x89PNG\r\n\x1a\n",
        ".jpg": b"\xff\xd8",
        ".jpeg": b"\xff\xd8",
        ".xlsx": b"PK",
        ".msg": bytes.fromhex("d0cf11e0a1b11ae1"),
    }
    if ext in sig and not data.startswith(sig[ext]):
        raise ValueError("File signature does not match extension")
    if ext == ".xlsx":
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            if (
                sum(i.file_size for i in z.infolist()) > 32 * 1024**2
                or len(z.infolist()) > 1000
            ):
                raise ValueError("Workbook exceeds expanded size limit")
    if ext not in sig and ext != ".eml":
        data.decode("utf-8-sig")
    return ext


def tabular(ext, data):
    if ext == ".csv":
        matrix = csv.reader(io.StringIO(data.decode("utf-8-sig")))
    else:
        import openpyxl

        book = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        matrix = book.active.values
    labels = next(matrix, [])
    if len(labels) > 80 or len(set(map(str, labels))) != len(labels):
        raise ValueError("Invalid or duplicate column headers")
    records = []
    for row in matrix:
        if any(v is not None and v != "" for v in row):
            records.append(dict(zip(labels, row)))
        if len(records) > 2000:
            raise ValueError("Limit imports to 2,000 rows")
    if ext == ".xlsx":
        book.close()
    return records


def ocr(data, pages, azure_allowed=True):
    from PIL import Image, ImageOps
    import pytesseract

    cfg = settings()
    fallback = "Cloud OCR disabled or outside configured limits"
    if (
        azure_allowed
        and cfg.azure_document_intelligence_enabled
        and len(data) <= cfg.azure_document_intelligence_max_mb * 1024**2
        and pages <= cfg.azure_document_intelligence_max_pages_per_request
    ):
        try:
            if reserve(
                "azure",
                datetime.now(timezone.utc).strftime("%Y-%m"),
                pages,
                cfg.azure_document_intelligence_monthly_page_budget,
            ):
                from azure.core.credentials import AzureKeyCredential
                from azure.ai.documentintelligence import DocumentIntelligenceClient

                with DocumentIntelligenceClient(
                    cfg.azure_document_intelligence_endpoint,
                    AzureKeyCredential(
                        cfg.azure_document_intelligence_key.get_secret_value()
                    ),
                    retry_total=0,
                    connection_timeout=5,
                    read_timeout=10,
                ) as client:
                    job = client.begin_analyze_document(
                        cfg.azure_document_intelligence_model,
                        body=io.BytesIO(data),
                        content_type="application/octet-stream",
                    )
                    result = job.result(timeout=cfg.ocr_timeout_seconds)
                    if result and len(result.pages) == pages:
                        parts = [
                            "\n".join(line.content for line in page.lines or [])
                            for page in result.pages
                        ]
                        if all(s.strip() for s in parts):
                            return parts, "Azure layout"
                fallback = "Cloud layout incomplete"
        except Exception:
            fallback = "Cloud provider unavailable"

    def recognize(im):
        if im.width * im.height > 16_000_000:
            raise ValueError("Image is too large for OCR")
        return pytesseract.image_to_string(
            ImageOps.autocontrast(ImageOps.grayscale(im)),
            timeout=cfg.ocr_timeout_seconds,
        )

    if data.startswith(b"%PDF"):
        import pypdfium2 as pdfium

        pdf = pdfium.PdfDocument(data)
        parts = []
        try:
            for i in range(len(pdf)):
                page = pdf[i]
                scale = min(cfg.ocr_render_dpi / 72, 3000 / max(page.get_size()))
                bitmap = page.render(scale=scale)
                try:
                    parts.append(recognize(bitmap.to_pil()))
                finally:
                    bitmap.close()
                    page.close()
        finally:
            pdf.close()
    else:
        with Image.open(io.BytesIO(data)) as im:
            parts = [recognize(im)]
    if not all(p.strip() for p in parts):
        raise ValueError("OCR found an unreadable page. Supply a clearer document.")
    return parts, "Tesseract / " + fallback


@lru_cache
def language():
    import spacy

    nlp = spacy.blank("en")
    ruler = nlp.add_pipe("entity_ruler")
    ruler.add_patterns(
        [
            {
                "label": "INSTRUMENT",
                "pattern": [{"LOWER": w.lower()} for w in name.split()],
                "id": name,
            }
            for name in (
                "FX Forward",
                "FX Spot",
                "FX Swap",
                "Interest Rate Swap",
                "Cash Equities",
            )
        ]
    )
    return nlp


def parse_pages(pages):
    raw, evidence = {}, {}
    for n, page in enumerate(pages, 1):
        for line in page.splitlines():
            m = re.match(r"\s*([\w /-]{2,42})\s*[:=]\s*(.+?)\s*$", line)
            if m and key(m[1]) in FIELDS:
                k = key(m[1])
                if k in raw and raw[k] != m[2]:
                    raise ValueError(f"Conflicting {k}. Review document versions.")
                raw[k] = m[2]
                evidence[k] = {"page": n, "text": line[:350]}
    if not raw.get("instrument"):
        for ent in language()(" ".join(pages)[:20000]).ents:
            if ent.label_ == "INSTRUMENT":
                raw["instrument"] = ent.ent_id_
                evidence["instrument"] = {"text": ent.text}
                break
    narrative = " ".join(pages)
    for k, pattern in (
        ("counterparty", r"\b(?:agreed|booked|executed)\s+(?:an?\s+)?(?:FX Forward|FX Spot|FX Swap|Interest Rate Swap|Cash Equities)\s+with\s+([A-Za-z][\w &'-]{0,70}?)(?=[.,;\n]|$)"),
        ("settlement_date", r"\bsettlement\s+(?:on\s+)?(\d{4}-\d{2}-\d{2}|\d{1,2} [A-Za-z]{3} \d{4})\b"),
    ):
        hits=list(re.finditer(pattern,narrative,re.I))
        if len(hits)==1 and k not in raw:
            raw[k]=hits[0][1];evidence[k]={"text":hits[0][0]}
    if raw.get("instrument") in ("FX Forward","FX Spot"):
        quote=re.search(r"\bagainst\s+([A-Z]{3})\s+at\s+(\d+(?:\.\d+)?)\b",narrative)
        if quote and re.search(r"\bbuy\s+[A-Z]{3}\s+\d",narrative,re.I):
            for field,value in (("sell_currency",quote[1]),("forward_rate" if raw["instrument"]=="FX Forward" else "spot_rate",quote[2])):
                if field not in raw:
                    raw[field]=value;evidence[field]={"text":quote[0]}
    for m in re.finditer(
        r"\b(buy|sell)\s+([A-Z]{3})\s+([0-9][\d,.]*[KMB]?)\b", narrative, re.I
    ):
        for suffix, value in (("_currency", m[2]), ("_amount", m[3])):
            k = m[1].lower() + suffix
            if k not in raw:
                raw[k] = value
                evidence[k] = {"text": m[0]}
    return raw, evidence


def swift(text):
    if "{2:I300" not in text and "{2:O300" not in text:
        raise ValueError("Only MT300 is supported")
    tags = dict(re.findall(r"^:(\w+):([^\r\n}]+)", text, re.M))
    # MT300 party A buys 32B and sells 33B. Supported fixtures identify our desk as party B.
    if tags.get("82A") is None or tags.get("87A") != "CONCDEMOXXX":
        raise ValueError("MT300 needs known booking-party perspective")
    raw = dict(
        instrument="FX Forward",
        reference=tags.get("20"),
        trade_date=tags.get("30T"),
        settlement_date=tags.get("30V"),
        counterparty=tags["82A"],
        settlement_instruction=tags.get("57A"),
    )
    for tag, leg in (("32B", "sell"), ("33B", "buy")):
        v = tags.get(tag, "")
        raw[leg + "_currency"] = v[:3]
        raw[leg + "_amount"] = v[3:].replace(",", ".")
    # MT300 36 is stated with sender quotation convention. Infer canonical sell per buy from principals and check quote.
    from decimal import Decimal

    buy, sell = Decimal(raw["buy_amount"]), Decimal(raw["sell_amount"])
    quote = Decimal(tags["36"].replace(",", "."))
    if quote * buy != sell and quote * sell != buy:
        raise ValueError("MT300 exchange-rate convention requires review")
    raw["forward_rate"] = format(sell / buy, "f")
    return raw


def extract(name, data, aliases=None):
    ext = validate_file(name, data)
    pages = []
    raw = {}
    provider = ext[1:].upper()
    if ext == ".pdf":
        import pdfplumber

        with pdfplumber.open(io.BytesIO(data)) as doc:
            if not 1 <= len(doc.pages) <= settings().max_document_pages:
                raise ValueError("PDF page limit exceeded")
            pages = [p.extract_text() or "" for p in doc.pages]
        if not all(p.strip() for p in pages):
            pages, provider = ocr(data, len(pages))
        else:
            provider = "PDF text"
    elif ext in (".jpg", ".jpeg", ".png"):
        pages, provider = ocr(data, 1)
    elif ext in (".xlsx", ".csv"):
        records = tabular(ext, data)
        if len(records) != 1:
            raise ValueError(
                "Confirmation files require one record. Use the blotter for multi-row imports."
            )
        raw = records[0]
    elif ext == ".eml":
        msg = BytesParser(policy=policy.default).parsebytes(data)
        body = msg.get_body(preferencelist=("plain",))
        pages = [body.get_content() if body else ""]
        if list(msg.iter_attachments()):
            raise ValueError("Upload email attachments separately for review")
    elif ext == ".msg":
        import extract_msg

        with extract_msg.Message(io.BytesIO(data)) as msg:
            pages = [msg.body or ""]
    elif ext == ".xml":
        from defusedxml.ElementTree import fromstring

        root = fromstring(data)
        # Explicit single-transaction subset plus canonical field names.
        names = {
            "TradId": "reference",
            "TradDt": "trade_date",
            "SttlmDt": "settlement_date",
            "CtrPtyNm": "counterparty",
            "XchgRate": "forward_rate",
            "BuyAmt": "buy_amount",
            "SellAmt": "sell_amount",
        }
        for el in root.iter():
            tag = el.tag.split("}")[-1]
            if len(el) or not el.text:
                continue
            k = names.get(tag, key(tag))
            if k in raw:
                raise ValueError("Repeated XML trade field requires review")
            raw[k] = el.text
            if tag in ("BuyAmt", "SellAmt"):
                raw[k.split("_")[0] + "_currency"] = el.get("Ccy")
    elif ext in (".mt", ".swift"):
        raw = swift(data.decode())
    elif ext == ".json":
        obj = json.loads(data)
        if isinstance(obj, dict) and "messages" not in obj:
            raw = obj
        else:
            pages = [
                str(m.get("text", ""))
                for m in (obj["messages"] if isinstance(obj, dict) else obj)
            ]
    else:
        pages = [data.decode("utf-8-sig")]
    if sum(map(len, pages)) > 500000:
        raise ValueError("Extracted text exceeds review limit")
    if re.search(
        r"\b(indicative|cancel(?:led|ed)?|negotiating|subject to|amendment pending)\b",
        " ".join(pages),
        re.I,
    ):
        raise ValueError("Non-final trading conversation requires review")
    if pages:
        raw, evidence = parse_pages(pages)
    else:
        evidence = {
            key(str(k)): {"text": str(v)[:350]}
            for k, v in raw.items()
            if key(str(k)) in FIELDS
        }
    return normalize(raw, aliases), evidence, provider
