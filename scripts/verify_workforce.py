"""Acceptance exercise against an isolated loopback Supabase + Mailpit. Creates synthetic tenant data."""

import base64
import hashlib
import hmac
import html
import os
import re
import secrets
import struct
import time
from urllib.parse import parse_qs, urlparse
from uuid import uuid4

import httpx
from fastapi.testclient import TestClient


def run():
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    mail = os.environ.get("WORKFORCE_MAILPIT", "http://127.0.0.1:55324")
    db_url = os.environ.get("DATABASE_URL", "")
    if any(
        urlparse(v).hostname not in {"localhost", "127.0.0.1", "::1"}
        for v in [url, mail, db_url]
    ):
        raise SystemExit(
            "Explicit disposable local Auth, Mailpit and database URLs required"
        )
    code = "QA" + uuid4().hex[:8].upper()
    os.environ["WORKFORCE_ORG_CODE"] = code
    from backend.app.settings import Settings

    Settings.model_config["env_file"] = None
    from backend.app import db, provisioning
    from backend.app.main import app
    from scripts.bootstrap import commission, import_hr, load_roster

    api = TestClient(app)
    anon = {"apikey": os.environ["SUPABASE_PUBLISHABLE_KEY"]}

    def expect(resp, status):
        if resp.status_code != status:
            raise AssertionError(
                f"{resp.request.method} {resp.request.url.path}: expected {status}, received {resp.status_code} ({resp.json().get('detail', 'provider response')})"
            )
        return resp

    def bearer(token):
        return {"Authorization": "Bearer " + token}

    records = load_roster("data/employee_roster.example.json")
    for row in records:
        row["corporate_email"] = (
            row["employee_id"].lower() + "@" + code.lower() + ".example"
        )
    records.append(
        dict(
            records[2],
            employee_id="NB009",
            full_name="Local Joiner",
            corporate_email="nb009@" + code.lower() + ".example",
        )
    )
    with db.engine().begin() as c:
        org = db.one(
            c,
            "insert into concordat.organizations(code,name) values(:code,:code) returning id",
            code=code,
        )["id"]
        db.one(c, "select pgmq.create(:q)", q="concordat_" + org.hex)
        import_hr(c, org, records)
        commission(c, org, ["NB-ADM-001", "NB-ADM-002"])
        commission(c, org, ["NB-ADM-001", "NB-ADM-002"])

    def drain():
        for _ in range(25):
            if not provisioning.run_one():
                return
        raise AssertionError("Jobs did not finish")

    drain()
    password = secrets.token_urlsafe(28)
    expect(
        httpx.post(
            url + "/auth/v1/signup",
            headers=anon,
            json={"email": "visitor@" + code + ".example", "password": password},
        ),
        422,
    )
    print("PASS closed provider signup")
    accounts = {}
    with db.engine().begin() as c:
        second = code + "B"
        other = db.one(
            c,
            "insert into concordat.organizations(code,name) values(:code,:code) returning id",
            code=second,
        )["id"]
        import_hr(
            c,
            other,
            [
                dict(
                    r,
                    corporate_email=r["employee_id"].lower()
                    + "@"
                    + second.lower()
                    + ".example",
                )
                for r in records
            ],
        )
        commission(c, other, ["NB-ADM-001", "NB-ADM-002"])
    drain()
    for number in ("NB006", "NB007", "UNKNOWN"):
        expect(
            api.post(
                "/api/v1/auth/login", json={"employee_id": number, "password": password}
            ),
            401,
        )
    expect(api.get("/api/v1/users"), 404)
    expect(api.post("/api/v1/register"), 404)

    def onboard(number, tenant=code):
        password = secrets.token_urlsafe(32)
        address = number.lower() + "@" + tenant.lower() + ".example"
        with db.engine().connect() as c:
            binding = db.one(
                c, "select p.status from concordat.profiles p where email=:e", e=address
            )
            assert binding and binding["status"] == "PENDING_ACTIVATION", (
                "Provider invitation missing its pending application binding"
            )
        inbox = httpx.get(
            mail + "/api/v1/search", params={"query": "to:" + address}
        ).json()["messages"]
        assert inbox, "Expected local invitation"
        msg = httpx.get(mail + "/api/v1/message/" + inbox[0]["ID"]).json()
        link = html.unescape(re.search(r'href="([^"]+)"', msg["HTML"]).group(1))
        if "token_hash=" in link:
            fields = parse_qs(urlparse(link).fragment)
            accept = {"token_hash": fields["token_hash"][0]}
            data = expect(
                api.post("/api/v1/auth/accept-invite", json=accept), 200
            ).json()
            expect(api.post("/api/v1/auth/accept-invite", json=accept), 401)
        else:
            raise AssertionError(
                "Local invitation template is missing its explicit acceptance step"
            )
        if number == "NB-ADM-001":
            weak = httpx.put(
                url + "/auth/v1/user",
                headers=anon | bearer(data["access_token"]),
                json={"password": "short"},
            )
            assert weak.status_code in (400, 422)
        expect(
            httpx.put(
                url + "/auth/v1/user",
                headers=anon | bearer(data["access_token"]),
                json={"password": password},
            ),
            200,
        )
        from unittest.mock import patch
        from backend.app.settings import settings

        if tenant == code and number == "NB-ADM-001":
            native = expect(
                httpx.post(
                    url + "/auth/v1/token?grant_type=password",
                    headers=anon,
                    json={"email": address, "password": password},
                ),
                200,
            ).json()
            expect(
                api.get("/api/v1/auth/session", headers=bearer(native["access_token"])),
                403,
            )
            print(
                "PASS unscreened native provider login cannot start workforce enrollment"
            )
        # Model a second deployment configured for the other organization.
        with patch.object(settings(), "workforce_org_code", tenant):
            tokens = expect(
                api.post(
                    "/api/v1/auth/login",
                    json={"employee_id": number, "password": password},
                ),
                200,
            ).json()
        headers = anon | bearer(tokens["access_token"])
        expect(api.get("/api/v1/me", headers=headers), 403)
        factor = expect(
            httpx.post(
                url + "/auth/v1/factors", headers=headers, json={"factor_type": "totp"}
            ),
            200,
        ).json()
        challenge = expect(
            httpx.post(
                url + "/auth/v1/factors/" + factor["id"] + "/challenge",
                headers=headers,
                json={},
            ),
            200,
        ).json()
        account_key = number if tenant == code else tenant + number
        accounts[account_key] = {
            "employee": number,
            "password": password,
            "totp": factor["totp"]["secret"],
        }
        key = factor["totp"]["secret"]
        key = base64.b32decode(key + "=" * (-len(key) % 8))
        digest = hmac.new(
            key, struct.pack(">Q", int(time.time()) // 30), hashlib.sha1
        ).digest()
        otp = str(
            (
                int.from_bytes(digest[digest[-1] & 15 : (digest[-1] & 15) + 4], "big")
                & 0x7FFFFFFF
            )
            % 1000000
        ).zfill(6)
        verified = expect(
            httpx.post(
                url + "/auth/v1/factors/" + factor["id"] + "/verify",
                headers=headers,
                json={"challenge_id": challenge["id"], "code": otp},
            ),
            200,
        ).json()
        accounts[account_key]["refresh"] = verified["refresh_token"]
        headers = anon | bearer(verified["access_token"])
        if tenant == code and number == "NB-ADM-001":
            assert "email" not in tokens
            replay = httpx.post(
                url + "/auth/v1/factors/" + factor["id"] + "/verify",
                headers=headers,
                json={"challenge_id": challenge["id"], "code": otp},
            )
            assert not replay.is_success
        me = expect(api.get("/api/v1/me", headers=headers), 200).json()
        assert me["employee_id"] == number and me["status"] == "APPROVED"
        return headers

    a, b = onboard("NB-ADM-001"), onboard("NB-ADM-002")
    assert accounts["NB-ADM-001"]["totp"] != accounts["NB-ADM-002"]["totp"]
    print(
        "PASS two local invitations, password setup, AAL1 denial, TOTP enrollment and AAL2 activation"
    )

    def directory(headers):
        return expect(api.get("/api/v1/iam", headers=headers), 200).json()

    unrelated = onboard("NB-ADM-001", second)
    assert all(
        e["corporate_email"].endswith("@" + second.lower() + ".example")
        for e in directory(unrelated)["employees"]
    )
    employees = {e["employee_id"]: e for e in directory(a)["employees"]}

    def provision(number, role, maker, checker):
        payload = {
            "employee": employees[number]["id"],
            "action": "provision",
            "role": role,
            "reason": "Operations coverage",
        }
        rid = expect(
            api.post("/api/v1/iam/requests", json=payload, headers=maker), 201
        ).json()["id"]
        path = "/api/v1/iam/requests/" + rid + "/review"
        note = {"accept": True, "reason": "Eligibility verified"}
        expect(api.post(path, json=note, headers=unrelated), 409)
        expect(api.post(path, json=note, headers=maker), 403)
        expect(api.post(path, json=note, headers=checker), 200)
        expect(api.post(path, json=note, headers=checker), 409)
        drain()
        return onboard(number)

    analyst = provision("NB003", "analyst", a, b)
    manager = provision("NB005", "operations_manager", b, a)
    print(
        "PASS maker/checker in both directions, self-review denial and duplicate review denial"
    )
    for headers in [analyst, manager]:
        expect(api.get("/api/v1/trades", headers=headers), 200)
        expect(api.get("/api/v1/iam", headers=headers), 403)
    expect(api.get("/api/v1/trades", headers=a), 403)
    for headers in [anon, a, analyst]:
        r = httpx.get(
            url + "/rest/v1/profiles", headers=headers | {"Accept-Profile": "concordat"}
        )
        assert r.status_code in (401, 403, 406)
        r = httpx.post(
            url + "/storage/v1/object/list/external-confirmations",
            headers=headers,
            json={"prefix": ""},
        )
        assert r.status_code in (400, 401, 403) or (
            r.status_code == 200 and r.json() == []
        )
    unaccepted = employees["NB008"]["id"]
    pending = expect(
        api.post(
            "/api/v1/iam/requests",
            headers=a,
            json={
                "employee": unaccepted,
                "action": "provision",
                "role": "analyst",
                "reason": "Invitation lifecycle check",
            },
        ),
        201,
    ).json()["id"]
    expect(
        api.post(
            "/api/v1/iam/requests/" + pending + "/review",
            headers=b,
            json={"accept": True, "reason": "Approved lifecycle check"},
        ),
        200,
    )
    from fastapi import HTTPException
    from unittest.mock import patch

    with patch.object(provisioning, "supa", side_effect=HTTPException(503)):
        assert provisioning.run_one()
    with db.engine().begin() as c:
        assert not db.one(
            c,
            "select id from concordat.profiles where employee_directory_id=:e",
            e=unaccepted,
        )
        assert (
            db.one(
                c,
                "update concordat.provisioning_jobs set updated_at=now()-interval '3 minutes' where employee=:e and state='sending' returning attempts",
                e=unaccepted,
            )["attempts"]
            == 1
        )
    drain()
    print("PASS interrupted delivery remains denied until worker retry")
    from scripts.verify_live import verify_trades

    verify_trades(api, org, analyst, manager, a)
    from scripts.verify_delivery import verify_delivery

    verify_delivery(api, org, manager, expect)
    if os.environ.get("WORKFORCE_BROWSER") == "1":
        from scripts.workforce_browser import exercise

        joiner = expect(
            api.post(
                "/api/v1/iam/requests",
                headers=b,
                json={
                    "employee": employees["NB009"]["id"],
                    "action": "provision",
                    "role": "analyst",
                    "reason": "New joiner verification",
                },
            ),
            201,
        ).json()["id"]
        expect(
            api.post(
                "/api/v1/iam/requests/" + joiner + "/review",
                headers=a,
                json={"accept": True, "reason": "Verified joiner eligibility"},
            ),
            200,
        )
        drain()
        exercise(accounts, code)

    def message_token(address, kind):
        for _ in range(10):
            found = httpx.get(
                mail + "/api/v1/search", params={"query": "to:" + address}
            ).json()["messages"]
            for item in found:
                msg = httpx.get(mail + "/api/v1/message/" + item["ID"]).json()
                link = html.unescape(re.search(r'href="([^"]+)"', msg["HTML"]).group(1))
                params = parse_qs(urlparse(link).fragment)
                if params.get("type") == [kind]:
                    return params["token_hash"][0]
            time.sleep(0.3)
        raise AssertionError("Mailpit message unavailable")

    if unaccepted:
        address = "nb008@" + code.lower() + ".example"
        previous = message_token(address, "invite")
        with db.engine().begin() as c:
            assert db.one(
                c,
                "update auth.users set confirmation_sent_at=now()-interval '2 hours', invited_at=now()-interval '2 hours' where email=:email returning id",
                email=address,
            )
        expect(
            api.post("/api/v1/auth/accept-invite", json={"token_hash": previous}), 401
        )
        with db.engine().connect() as c:
            age = db.one(
                c,
                "select extract(epoch from now()-updated_at) as seconds from concordat.provisioning_jobs where employee=:e",
                e=unaccepted,
            )["seconds"]
        if age < 61:
            time.sleep(61 - float(age))
        expect(
            api.post(
                "/api/v1/iam/employees/" + unaccepted + "/resend",
                headers=a,
                json={"reason": "Expired email replacement"},
            ),
            200,
        )
        drain()
        updated = message_token(address, "invite")
        assert previous != updated, "Expected a replacement local invitation"
        expect(
            api.post("/api/v1/auth/accept-invite", json={"token_hash": previous}), 401
        )
        expect(
            api.post("/api/v1/auth/accept-invite", json={"token_hash": updated}), 200
        )
        print("PASS replacement invitation invalidates the earlier link")
    expect(api.post("/api/v1/auth/recover", json={"employee_id": "NB005"}), 202)
    reset = message_token("nb005@" + code.lower() + ".example", "recovery")
    rec = expect(
        httpx.post(
            url + "/auth/v1/verify",
            headers=anon,
            json={"type": "recovery", "token_hash": reset},
        ),
        200,
    ).json()
    expect(api.get("/api/v1/me", headers=bearer(rec["access_token"])), 403)
    expect(api.get("/api/v1/auth/session", headers=bearer(rec["access_token"])), 403)
    print(
        "PASS cross-tenant admin isolation, replayed OTP denial and recovery-only session isolation"
    )
    from scripts.verify_access_controls import verify

    def authenticate(head):
        factor = expect(httpx.get(url + "/auth/v1/user", headers=head), 200).json()[
            "factors"
        ][0]["id"]
        challenge = expect(
            httpx.post(
                url + "/auth/v1/factors/" + factor + "/challenge", headers=head, json={}
            ),
            200,
        ).json()
        key = accounts["NB003"]["totp"]
        digest = hmac.new(
            base64.b32decode(key + "=" * (-len(key) % 8)),
            struct.pack(">Q", int(time.time()) // 30),
            hashlib.sha1,
        ).digest()
        offset = digest[-1] & 15
        otp = str(
            (int.from_bytes(digest[offset : offset + 4], "big") & 0x7FFFFFFF) % 1000000
        ).zfill(6)
        upgraded = expect(
            httpx.post(
                url + "/auth/v1/factors/" + factor + "/verify",
                headers=head,
                json={"challenge_id": challenge["id"], "code": otp},
            ),
            200,
        ).json()
        return anon | bearer(upgraded["access_token"])

    def login_analyst():
        relog = expect(
            api.post(
                "/api/v1/auth/login",
                json={
                    "employee_id": "NB003",
                    "password": accounts["NB003"]["password"],
                },
            ),
            200,
        ).json()
        return authenticate(anon | bearer(relog["access_token"]))

    verify(api, org, employees, a, b, analyst, manager, drain, expect, login_analyst)
    expect(
        api.post(
            "/api/v1/iam/employees/" + employees["NB003"]["id"] + "/suspend",
            headers=b,
            json={"reason": "Temporary access hold"},
        ),
        200,
    )
    expect(api.get("/api/v1/trades", headers=analyst), 403)
    rid = expect(
        api.post(
            "/api/v1/iam/requests",
            headers=a,
            json={
                "employee": employees["NB003"]["id"],
                "role": "analyst",
                "action": "reactivate",
                "reason": "Return approved by HR",
            },
        ),
        201,
    ).json()["id"]
    expect(
        api.post(
            "/api/v1/iam/requests/" + rid + "/review",
            headers=b,
            json={"accept": True, "reason": "Return confirmed"},
        ),
        200,
    )
    drain()
    expect(api.get("/api/v1/me", headers=analyst), 403)
    renewed = httpx.post(
        url + "/auth/v1/token?grant_type=refresh_token",
        headers=anon,
        json={"refresh_token": accounts["NB003"]["refresh"]},
    )
    if renewed.is_success:
        expect(
            api.get("/api/v1/me", headers=bearer(renewed.json()["access_token"])), 403
        )
    time.sleep(31 - time.time() % 30)
    fresh = login_analyst()
    expect(api.get("/api/v1/me", headers=fresh), 200)
    signed_out = httpx.post(url + "/auth/v1/logout", headers=fresh)
    assert signed_out.status_code in (200, 204)
    assert api.get("/api/v1/me", headers=fresh).status_code in (401, 403)
    expect(api.post("/api/v1/auth/recover", json={"employee_id": "NB003"}), 202)
    reset = message_token("nb003@" + code.lower() + ".example", "recovery")
    rec = expect(
        httpx.post(
            url + "/auth/v1/verify",
            headers=anon,
            json={"type": "recovery", "token_hash": reset},
        ),
        200,
    ).json()
    reset_headers = anon | bearer(rec["access_token"])
    new_password = secrets.token_urlsafe(32)
    expect(
        api.post(
            "/api/v1/auth/password",
            headers=reset_headers,
            json={"password": new_password},
        ),
        403,
    )
    time.sleep(31 - time.time() % 30)
    recovered = authenticate(reset_headers)
    expect(api.get("/api/v1/me", headers=recovered), 403)
    expect(
        api.post(
            "/api/v1/auth/password", headers=recovered, json={"password": new_password}
        ),
        200,
    )
    expect(
        api.post(
            "/api/v1/auth/login",
            json={"employee_id": "NB003", "password": accounts["NB003"]["password"]},
        ),
        401,
    )
    expect(
        api.post(
            "/api/v1/auth/login",
            json={"employee_id": "NB003", "password": new_password},
        ),
        200,
    )
    print(
        "PASS recovery requires bound TOTP, replaces password and denies old credentials"
    )
    with db.engine().begin() as c:
        db.one(
            c,
            "update concordat.employee_directory set employment_status='terminated' where id=:e returning id",
            e=employees["NB003"]["id"],
        )
    drain()
    with db.engine().begin() as c:
        assert db.one(
            c,
            "select applied_until is not null as done from concordat.auth_disablement d join concordat.profiles p on p.id=d.profile where p.employee_directory_id=:e",
            e=employees["NB003"]["id"],
        )["done"]
        db.one(
            c,
            "update concordat.employee_directory set employment_status='active' where id=:e returning id",
            e=employees["NB003"]["id"],
        )
    expect(
        api.post(
            "/api/v1/auth/login",
            json={"employee_id": "NB003", "password": accounts["NB003"]["password"]},
        ),
        401,
    )
    rid = expect(
        api.post(
            "/api/v1/iam/requests",
            headers=a,
            json={
                "employee": employees["NB003"]["id"],
                "role": "analyst",
                "action": "reactivate",
                "reason": "Verified rehire from HR",
            },
        ),
        201,
    ).json()["id"]
    expect(
        api.post(
            "/api/v1/iam/requests/" + rid + "/review",
            headers=b,
            json={"accept": True, "reason": "Rehire confirmed"},
        ),
        200,
    )
    drain()
    with db.engine().connect() as c:
        assert db.one(
            c,
            "select u.banned_until is null as restored from auth.users u join concordat.profiles p on p.id=u.id where p.employee_directory_id=:e",
            e=employees["NB003"]["id"],
        )["restored"]
    print(
        "PASS termination disables provider access, HR return alone stays denied, independent reactivation restores provider access"
    )
    print(
        "PASS reactivation keeps the original session denied after refresh, fresh password and TOTP restore access, logout revokes access"
    )
    print(
        "PASS role separation, private PostgREST, private Storage and live session suspension"
    )


if __name__ == "__main__":
    run()
