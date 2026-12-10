from pathlib import Path
from email.message import EmailMessage
import json, csv
from reportlab.pdfgen.canvas import Canvas
from openpyxl import Workbook
from PIL import Image, ImageDraw, ImageFont
from backend.app.oms import EXTERNAL, FLAGSHIP


def run():
    folder = Path("sample-data")
    folder.mkdir(exist_ok=True)
    text = "\n".join(
        k.replace("_", " ").title() + ": " + v for k, v in EXTERNAL.items()
    )
    (folder / "forward-confirmation.txt").write_text(text)
    (folder / "corrected-confirmation.json").write_text(
        json.dumps(dict(FLAGSHIP, reference=EXTERNAL["reference"]), indent=2)
    )
    pdf = Canvas(str(folder / "forward-confirmation.pdf"), invariant=1)
    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(50, 775, "FX Forward confirmation")
    pdf.setFont("Helvetica", 11)
    pdf.drawString(
        50, 748, "Illustrative transaction / booking institution perspective"
    )
    for i, line in enumerate(text.splitlines()):
        pdf.drawString(50, 705 - i * 22, line)
    pdf.save()
    dest = Path("frontend/public/samples")
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "forward-confirmation.pdf").write_bytes(
        (folder / "forward-confirmation.pdf").read_bytes()
    )
    msg = EmailMessage()
    msg["From"] = "desk@example.invalid"
    msg["To"] = "ops@example.invalid"
    msg["Subject"] = "Synthetic confirmation"
    msg.set_content(text)
    (folder / "confirmation.eml").write_bytes(msg.as_bytes())
    image = Image.new("RGB", (1100, 650), "white")
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default(size=24)
    draw.multiline_text((35, 35), text, fill="black", font=font, spacing=8)
    image.save(folder / "scanned-confirmation.png")
    wb = Workbook()
    sheet = wb.active
    sheet.append(list(EXTERNAL))
    sheet.append(list(EXTERNAL.values()))
    wb.save(folder / "confirmation.xlsx")
    with (folder / "internal-trades.csv").open("w", newline="") as out:
        w = csv.DictWriter(out, fieldnames=list(FLAGSHIP))
        w.writeheader()
        w.writerow(FLAGSHIP)
    (folder / "quote-chat.json").write_text(
        json.dumps(
            {"messages": [{"text": "Indicative quote, subject to confirmation."}]}
        )
    )
    (folder / "mt300.swift").write_text(
        "{2:I300DEMO}{4:\n:20:HSBC-FX-8902\n:82A:HSBC\n:87A:CONCDEMOXXX\n:30T:20261209\n:30V:20261211\n:36:85,45\n:32B:INR85450000,00\n:33B:USD1000000,00\n:57A:SSI-USDINR-01\n-}"
    )
    (folder / "ground-truth.json").write_text(
        json.dumps(
            {
                "internal": FLAGSHIP,
                "external": EXTERNAL,
                "outcome": "UNMATCHED",
                "differences": ["sell_amount", "forward_rate"],
                "disputed_amount": "250000",
                "currency": "INR",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    run()
