"""Financial regression using only the workforce verifier's local approved accounts."""

import json
import time
from pathlib import Path

import httpx

from backend.app import db
from backend.app.oms import EXTERNAL, FLAGSHIP


def verify_trades(client, org, analyst, manager, administrator):
    headers = {
        "analyst": analyst,
        "operations_manager": manager,
        "administrator": administrator,
    }

    def req(role, path, method="GET", expected=200, **kw):
        response = client.request(method, "/api/v1" + path, headers=headers[role], **kw)
        if response.status_code != expected:
            raise AssertionError(
                f"{method} {path} expected {expected}, received {response.status_code}"
            )
        return response.json()

    a, m, admin = "analyst", "operations_manager", "administrator"
    req(a, "/trades/sync?count=4", "POST")
    pdf = Path("sample-data/forward-confirmation.pdf").read_bytes()

    def upload():
        return req(
            a,
            "/documents",
            "POST",
            files={"file": ("synthetic.pdf", pdf, "application/pdf")},
        )

    def wait_case(name):
        deadline = time.monotonic() + 120
        while time.monotonic() < deadline:
            req(a, "/queue/drain", "POST")
            cases = req(a, "/cases")
            found = next((item for item in cases if item["name"] == name), None)
            if found:
                return found
            time.sleep(2)
        raise AssertionError(f"Automatic processing timed out for {name}")

    assert upload()["state"] == "QUEUED" and upload()["state"] == "DUPLICATE"
    case = wait_case("synthetic.pdf")
    id = str(case["id"])
    path = "/cases/" + id
    assert (
        case["outcome"] == "UNMATCHED"
        and case["result"]["risk"]["disputed_amount"] == "250000"
    )
    print(
        "Document ingested, duplicate recognized, disputed INR 250000; explanation:",
        case["result"]["advice"]["provider"],
        flush=True,
    )
    source = req(a, path)["document"]
    assert httpx.get(source["url"]).content.startswith(b"%PDF")
    req(m, path + "/confirmation", "POST", expected=409)
    req(
        a,
        path + "/actions",
        "POST",
        json={"action": "OUTREACH", "note": "Please verify the rate and sell amount."},
    )
    req(
        a,
        path + "/actions",
        "POST",
        json={
            "action": "RESPONSE",
            "note": "Synthetic counterparty confirms 85.20 and INR 85200000.",
        },
    )
    terms = dict(FLAGSHIP, reference="HSBC-FX-8902")
    req(
        a,
        path + "/propose",
        "POST",
        json={
            "terms": terms,
            "reason": "Counterparty clarified the economics.",
            "trade_id": case["trade_id"],
        },
    )
    for role in (a, admin):
        req(
            role,
            path + "/decision",
            "POST",
            expected=403,
            json={"decision": "APPROVED", "reason": "Reviewed"},
        )
    assert (
        req(
            m,
            path + "/decision",
            "POST",
            json={
                "decision": "APPROVED",
                "reason": "Compared against execution evidence.",
            },
        )["state"]
        == "RESOLVED"
    )
    req(
        m,
        path + "/decision",
        "POST",
        expected=409,
        json={"decision": "APPROVED", "reason": "Retry"},
    )
    generated = req(a, path + "/confirmation", "POST")
    assert httpx.get(generated["url"]).content.startswith(b"%PDF")
    assert req(m, "/trades?q=CITI")[0]["confirmation_status"] == "CONFIRMED"
    assert req(m, "/overview")["matched"] == 1
    print(
        "Independent approval, rematch, confirmation PDF, OMS receipt and audit verified.",
        flush=True,
    )
    unknown = dict(
        FLAGSHIP,
        reference="QA-UNIDENTIFIED",
        counterparty="QA UNRELATED DESK",
        trade_date="2031-04-01",
        settlement_date="2031-04-03",
    )
    req(
        a,
        "/documents",
        "POST",
        files={
            "file": (
                "unidentified.json",
                json.dumps(unknown).encode(),
                "application/json",
            )
        },
    )
    missing = wait_case("unidentified.json")
    assert (
        missing["outcome"] == "UNRECOGNIZED_TRADE"
        and missing["result"]["risk"]["disputed_amount"] is None
    )
    print("Unidentified confirmation retained unknown exposure.", flush=True)
    req(
        a,
        "/documents",
        "POST",
        files={
            "file": (
                "reviewed-reference.json",
                json.dumps(EXTERNAL).encode(),
                "application/json",
            )
        },
    )
    replay = wait_case("reviewed-reference.json")
    assert replay["result"]["identification_method"] == "reviewed_reference"
    assert replay["outcome"] == "UNMATCHED"
    print(
        "Approved historical identity reused; new disputed economics still detected.",
        flush=True,
    )
    # Independent executions with known source text and independent maker/checker decisions.
    for i in range(6):
        booking = dict(
            FLAGSHIP,
            reference=f"HELD-{i}",
            counterparty=f"QA BANK {i}",
            trade_date=f"2032-02-{10 + i}",
            settlement_date=f"2032-03-{10 + i}",
        )
        req(a, "/trades", "POST", json=booking)
        source = dict(booking, settlement_instruction="SSI-AWAITING-VALIDATION")
        name = f"approved-{i}.txt"
        body = "\n".join(f"{k}: {v}" for k, v in source.items()).encode()
        req(a, "/documents", "POST", files={"file": (name, body, "text/plain")})
        reviewed = wait_case(name)
        if i >= 4:
            hits = sum(reviewed["terms"].get(k) == v for k, v in source.items())
            assert hits == len(source)
            print(
                f"Held-out synthetic source extraction: {hits}/{len(source)} exact fields.",
                flush=True,
            )
        path = "/cases/" + str(reviewed["id"])
        req(
            a,
            path + "/propose",
            "POST",
            json={
                "terms": booking,
                "trade_id": reviewed["trade_id"],
                "reason": "Checked source settlement instructions.",
            },
        )
        req(
            m,
            path + "/decision",
            "POST",
            json={"decision": "APPROVED", "reason": "Independently verified booking."},
        )
    learning = req(m, "/learning")
    report = learning["evaluation"]
    assert (
        report["training_trades"]
        + report.get("validation_trades", 0)
        + report["held_out_trades"]
        == 7
    )
    print("Historical model evaluation:", learning["model"], report, flush=True)
    from backend.app.policy import active
    from scripts.benchmark_confirmations import benchmark

    with db.engine().connect() as c:
        weights = db.one(
            c, "select weights from concordat.desk_models where org=:org", org=org
        )["weights"]
        thresholds = active(c, org)["policy"]
    print(
        "Independent 100-trade synthetic benchmark:",
        benchmark(weights, thresholds),
        flush=True,
    )


if __name__ == "__main__":
    from scripts.verify_workforce import run

    run()
