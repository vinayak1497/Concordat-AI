"""Lifecycle and authorization regression checks on synthetic, loopback-only fixtures."""

from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from backend.app import db


def verify(api, org, employees, a, b, analyst, manager, drain, expect, login_analyst):
    target = employees["NB004"]["id"]

    def request(
        employee=target, role="analyst", maker=a, action="provision", status=201
    ):
        resp = expect(
            api.post(
                "/api/v1/iam/requests",
                headers=maker,
                json={
                    "employee": employee,
                    "role": role,
                    "action": action,
                    "reason": "Employee access review",
                },
            ),
            status,
        )
        return resp.json().get("id")

    def decide(rid, headers=b, accept=True, status=200):
        return expect(
            api.post(
                "/api/v1/iam/requests/" + rid + "/review",
                headers=headers,
                json={"reason": "HR evidence reviewed", "accept": accept},
            ),
            status,
        )

    for number in ("NB006", "NB007"):
        request(employees[number]["id"], status=409)
    request(role="administrator", status=409)
    request(employees["NB-ADM-001"]["id"], role="administrator", status=403)
    request(str(uuid4()), status=404)
    r = request()
    request(status=409)
    decide(r, headers=analyst, status=403)
    decide(r, accept=False)
    with db.engine().connect() as c:
        assert not db.one(
            c, "select id from concordat.provisioning_jobs where request=:id", id=r
        )
    r = request()
    expect(
        api.post(
            "/api/v1/iam/requests/" + r + "/cancel",
            headers=a,
            json={"reason": "Requirement withdrawn"},
        ),
        200,
    )
    decide(r, status=409)
    r = request()
    with db.engine().begin() as c:
        c.execute(
            text(
                "update concordat.employee_directory set employment_status='on_leave' where id=:id"
            ),
            {"id": target},
        )
    decide(r, status=409)
    with db.engine().begin() as c:
        c.execute(
            text(
                "update concordat.employee_directory set employment_status='active' where id=:id"
            ),
            {"id": target},
        )
    r = request()

    def concurrent_review(_):
        return api.post(
            "/api/v1/iam/requests/" + r + "/review",
            headers=b,
            json={"reason": "Independent review", "accept": True},
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(concurrent_review, [1, 2])) == [200, 409]
    with db.engine().begin() as c:
        c.execute(
            text(
                "update concordat.employee_directory set employment_status='terminated' where id=:id"
            ),
            {"id": target},
        )
    drain()
    with db.engine().connect() as c:
        assert (
            db.one(
                c,
                "select state from concordat.provisioning_jobs where request=:id",
                id=r,
            )["state"]
            == "exception"
        )
        assert not db.one(
            c,
            "select id from concordat.profiles where employee_directory_id=:id",
            id=target,
        )
        for role in ("anon", "authenticated"):
            assert not db.one(
                c,
                "select has_schema_privilege(:r,'concordat','usage') as allowed",
                r=role,
            )["allowed"]
            assert not db.rows(
                c,
                """select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
                 where n.nspname='concordat' and c.relkind in ('r','v') and has_table_privilege(:r,c.oid,'SELECT,INSERT,UPDATE,DELETE')""",
                r=role,
            )
            assert not db.rows(
                c,
                """select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                 where n.nspname='concordat' and has_function_privilege(:r,p.oid,'EXECUTE')""",
                r=role,
            )
        assert (
            db.one(
                c,
                "select count(*) as n from concordat.security_events where org=:org and event like '%.denied'",
                org=org,
            )["n"]
            > 0
        )
        assert (
            db.one(
                c,
                "select count(*) as n from concordat.bootstrap_seats where org=:org",
                org=org,
            )["n"]
            == 2
        )
        other = db.one(
            c,
            "select e.id from concordat.employee_directory e where e.org<>:org and e.employee_id='NB004' limit 1",
            org=org,
        )
    if other:
        request(str(other["id"]), status=404)
    try:
        with db.engine().begin() as c:
            c.execute(
                text("update concordat.documents set path='invalid' where org=:org"),
                {"org": org},
            )
    except IntegrityError:
        pass
    else:
        raise AssertionError("Tenant object path constraint was not applied")
    # Role review and direct admin financial access are checked with real sessions.
    for path in ("/policies", "/learning", "/audit", "/cases", "/documents"):
        expect(api.get("/api/v1" + path, headers=a), 403)
    current = expect(api.get("/api/v1/policies", headers=analyst), 200).json()["active"]
    change = {
        "base_version": current["version"],
        "policy": current["policy"],
        "reason": "Review operational tolerance",
    }
    expect(api.post("/api/v1/policies", headers=a, json=change), 403)
    proposal = expect(
        api.post("/api/v1/policies", headers=analyst, json=change), 200
    ).json()
    route = "/api/v1/policies/" + proposal["id"] + "/review"
    expect(
        api.post(
            route,
            headers=analyst,
            json={"accept": True, "reason": "Reviewed tolerance"},
        ),
        403,
    )
    expect(
        api.post(
            route,
            headers=manager,
            json={"accept": True, "reason": "Reviewed tolerance"},
        ),
        200,
    )
    expect(
        api.post(
            route,
            headers=manager,
            json={"accept": True, "reason": "Reviewed tolerance"},
        ),
        409,
    )
    expect(api.post("/api/v1/policies", headers=analyst, json=change), 409)
    with db.engine().begin() as c:
        other_org = db.one(
            c, "select id from concordat.organizations where id<>:org limit 1", org=org
        )["id"]
        for table, field in (
            ("events", "actor"),
            ("cases", "document_id"),
            ("documents", "owner_id"),
            ("approvals", "maker"),
            ("oms_receipts", "trade_id"),
            ("rule_changes", "checker"),
        ):
            # Verify constraints using a synthetic tenant key on the same local account records.
            try:
                with c.begin_nested():
                    if table == "events":
                        c.execute(
                            text(
                                "update concordat.security_events set event='test' where org=:org"
                            ),
                            {"org": org},
                        )
                    elif table == "oms_receipts":
                        c.execute(
                            text(
                                "insert into concordat.trades(org,reference,instrument,counterparty,trade_date,terms,source) values(:other,'TEST','TEST','TEST',current_date,'{}','fixture')"
                            ),
                            {"other": other_org},
                        )
                        c.execute(
                            text(
                                "update concordat.oms_receipts set trade_id=(select id from concordat.trades where org=:other and reference='TEST' limit 1) where org=:org"
                            ),
                            {"org": org, "other": other_org},
                        )
                    else:
                        c.execute(
                            text(
                                f"update concordat.{table} set org=:other where org=:org"
                            ),
                            {"org": org, "other": other_org},
                        )
            except Exception as exc:
                if getattr(getattr(exc, "orig", None), "sqlstate", None) not in (
                    "23503",
                    "23514",
                    "P0001",
                ):
                    raise
            else:
                raise AssertionError(
                    "Expected protected relationship: " + table + "." + field
                )
    print(
        "PASS independent rule review, stale policy rejection and database relationship constraints"
    )
    current = expect(api.get("/api/v1/policies", headers=analyst), 200).json()["active"]
    change["base_version"] = current["version"]
    pending = expect(
        api.post("/api/v1/policies", headers=analyst, json=change), 200
    ).json()
    with db.engine().begin() as c:
        c.execute(
            text(
                "update concordat.employee_directory set eligible_roles=array['operations_manager'] where id=:e"
            ),
            {"e": employees["NB003"]["id"]},
        )
    expect(api.get("/api/v1/me", headers=analyst), 403)
    path = "/api/v1/policies/" + pending["id"] + "/review"
    expect(
        api.post(
            path,
            headers=manager,
            json={"accept": True, "reason": "Stale proposer verification"},
        ),
        409,
    )
    rid = request(
        employees["NB003"]["id"], role="operations_manager", action="role_change"
    )
    decide(rid)
    drain()
    with db.engine().begin() as c:
        changed = db.one(
            c,
            "select role from concordat.profiles where employee_directory_id=:e",
            e=employees["NB003"]["id"],
        )
        assert changed["role"] == "operations_manager"
        assert not db.one(
            c,
            "select id from concordat.cases where org=:org and assignee is not null and state<>'RESOLVED' limit 1",
            org=org,
        )
    moved = login_analyst()
    expect(api.get("/api/v1/overview", headers=moved), 200)
    expect(
        api.post(
            path,
            headers=moved,
            json={
                "accept": True,
                "reason": "Attempted self approval after role change",
            },
        ),
        403,
    )
    print("PASS newly promoted manager cannot approve their own financial policy")
    expect(
        api.post(
            path,
            headers=manager,
            json={"accept": False, "reason": "Return to authorized proposer"},
        ),
        200,
    )
    with db.engine().begin() as c:
        c.execute(
            text(
                "update concordat.employee_directory set eligible_roles=array['analyst'] where id=:e"
            ),
            {"e": employees["NB003"]["id"]},
        )
    rid = request(employees["NB003"]["id"], role="analyst", action="role_change")
    decide(rid)
    drain()
    expect(api.get("/api/v1/me", headers=analyst), 403)
    print(
        "PASS mover, stale maker denial, manager return, unassigned work and role change cutoff"
    )
    rid = request(
        employees["NB005"]["id"], role="operations_manager", action="sensitive_recovery"
    )
    decide(rid)
    drain()
    expect(api.get("/api/v1/overview", headers=manager), 403)
    with db.engine().connect() as c:
        row = db.one(
            c,
            "select bound_factor,status from concordat.profiles where employee_directory_id=:e",
            e=employees["NB005"]["id"],
        )
        assert row == {"bound_factor": None, "status": "PENDING_ACTIVATION"}
    print(
        "PASS HR eligibility, conflicts, cancellation, rejection, racing reviewers, HR termination before execution, database grants, recovery and scoped audit"
    )
