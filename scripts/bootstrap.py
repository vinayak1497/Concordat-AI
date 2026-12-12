"""Offline local HR import and one-time commissioning of two independent admin seats."""

import argparse
import csv
import json
from pathlib import Path
from urllib.parse import urlparse
from uuid import UUID

from sqlalchemy import text

from backend.app import db
from backend.app.settings import settings


def local_only():
    cfg = settings()
    for url in (str(cfg.supabase_url), cfg.database_url.get_secret_value()):
        if urlparse(url).hostname not in {"127.0.0.1", "localhost", "::1"}:
            raise SystemExit(
                "This commissioning utility requires explicit local Auth and database URLs."
            )


def load_roster(path):
    with open(path, encoding="utf-8-sig", newline="") as source:
        rows = (
            json.load(source)
            if Path(path).suffix.lower() == ".json"
            else list(csv.DictReader(source))
        )
    if not isinstance(rows, list) or not rows:
        raise ValueError("Expected a non-empty employee list")
    for key in ("employee_id", "corporate_email"):
        values = {row[key].strip().casefold() for row in rows}
        if "" in values or len(values) != len(rows):
            raise ValueError(f"Missing or duplicate {key}")
    return rows


def import_hr(c, org, records):
    for row in records:
        params = {
            k: row[k].strip()
            for k in (
                "employee_id",
                "full_name",
                "corporate_email",
                "department",
                "designation",
                "employment_status",
                "joining_date",
            )
        }
        params.update(
            employee_id=params["employee_id"].upper(),
            corporate_email=params["corporate_email"].lower(),
            roles=[v.strip() for v in row["eligible_roles"].split("|") if v.strip()],
            org=org,
        )
        c.execute(
            text("""insert into concordat.employee_directory(org,employee_id,full_name,corporate_email,department,designation,employment_status,joining_date,eligible_roles)
            values(:org,:employee_id,:full_name,:corporate_email,:department,:designation,:employment_status,cast(:joining_date as date),cast(:roles as text[]))
            on conflict(org,employee_id) do update set full_name=excluded.full_name,corporate_email=excluded.corporate_email,
            department=excluded.department,designation=excluded.designation,employment_status=excluded.employment_status,
            joining_date=excluded.joining_date,eligible_roles=excluded.eligible_roles where
            (employee_directory.full_name,employee_directory.corporate_email,employee_directory.department,employee_directory.designation,
             employee_directory.employment_status,employee_directory.joining_date,employee_directory.eligible_roles) is distinct from
            (excluded.full_name,excluded.corporate_email,excluded.department,excluded.designation,excluded.employment_status,excluded.joining_date,excluded.eligible_roles)"""),
            params,
        )


def renew_expired_seat(c, org, number):
    """Queue only an existing unclaimed demo seat, never change its identity."""
    local_only()
    seat = db.one(
        c,
        """update concordat.provisioning_jobs j set state='queued',updated_at=now(),error_code=null
        from concordat.bootstrap_seats b, concordat.employee_directory e, concordat.profiles p, auth.users u
        where b.org=:org and j.org=b.org and j.bootstrap_employee=b.employee and j.employee=b.employee
        and e.id=b.employee and e.org=b.org and e.employee_id=:number and e.employment_status='active'
        and 'administrator'=any(e.eligible_roles) and e.joining_date<=current_date
        and p.employee_directory_id=e.id and p.id=j.auth_uid and p.org=b.org and p.role='administrator'
        and p.status='PENDING_ACTIVATION' and p.invitation_accepted_at is null and p.bound_factor is null
        and u.id=p.id and lower(u.email)=e.corporate_email and p.email=e.corporate_email
        and u.email_confirmed_at is null and u.confirmation_sent_at<now()-interval '30 minutes'
        and j.request is null and j.state='done' and j.updated_at<now()-interval '1 minute'
        returning j.employee""",
        org=org,
        number=number,
    )
    if not seat:
        raise ValueError("No expired, unclaimed local administrator invitation")
    db.security_event(c, org, None, seat["employee"], "bootstrap.renewal_requested")


def commission(c, org, numbers):
    if len(set(numbers)) != 2:
        raise ValueError("Two different eligible employees are required")
    existing = db.rows(
        c,
        """select e.employee_id from concordat.bootstrap_seats s
        join concordat.employee_directory e on e.id=s.employee where s.org=:org order by s.seat""",
        org=org,
    )
    if existing:
        if [row["employee_id"] for row in existing] == list(numbers):
            return
        raise ValueError("Bootstrap has already closed for this organization")
    if db.one(
        c,
        "select id from concordat.profiles where org=:org and status='APPROVED' and role='administrator' limit 1",
        org=org,
    ):
        raise ValueError("Use independent admin review for this organization")
    for seat, number in enumerate(numbers, 1):
        row = db.one(
            c,
            """select id from concordat.employee_directory where org=:org and employee_id=:number and employment_status='active'
            and joining_date<=current_date and 'administrator'=any(eligible_roles) for update""",
            org=org,
            number=number,
        )
        if not row:
            raise ValueError("An administrator seat is ineligible")
        db.one(
            c,
            "insert into concordat.bootstrap_seats(org,seat,employee) values(:org,:seat,:id) returning seat",
            org=org,
            seat=seat,
            **row,
        )
        db.one(
            c,
            "insert into concordat.provisioning_jobs(org,employee,bootstrap_employee) values(:org,:id,:id) returning id",
            org=org,
            **row,
        )
        db.one(
            c,
            "insert into concordat.security_events(org,target,event) values(:org,:id,'bootstrap.seat_commissioned') returning id",
            org=org,
            **row,
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--org", default="NIXA")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("import").add_argument("roster")
    commands.add_parser("commission").add_argument("employees", nargs=2)
    commands.add_parser("renew-expired").add_argument("employee")
    reconcile = commands.add_parser("reconcile")
    reconcile.add_argument("employee")
    reconcile.add_argument("auth_uuid", type=UUID)
    args = parser.parse_args()
    local_only()
    with db.engine().begin() as c:
        tenant = db.one(
            c,
            "select id from concordat.organizations where code=:code and active for update",
            code=args.org,
        )
        if not tenant:
            raise SystemExit("Unknown organization")
        if args.command == "import":
            import_hr(c, tenant["id"], load_roster(args.roster))
        elif args.command == "renew-expired":
            renew_expired_seat(c, tenant["id"], args.employee)
        elif args.command == "reconcile":
            # Explicit offline HR and Auth identity verification; access remains suspended until reviewed.
            row = db.one(
                c,
                """update concordat.profiles p set employee_directory_id=e.id,
                full_name=e.full_name,email=e.corporate_email,employee_id=e.employee_id,department=e.department,
                status='SUSPENDED',status_reason='Offline HR identity reconciliation',invitation_accepted_at=now(),
                session_cutoff=clock_timestamp(),access_version=p.access_version+1
                from concordat.employee_directory e,auth.users u where p.id=:uid and u.id=p.id
                and p.org=:org and e.org=p.org and p.status='QUARANTINED' and p.employee_directory_id is null
                and e.employee_id=:employee and e.employment_status='active' and u.email_confirmed_at is not null
                and lower(u.email)=e.corporate_email returning e.id""",
                org=tenant["id"],
                employee=args.employee,
                uid=args.auth_uuid,
            )
            if not row:
                raise ValueError("Verified identity and tenant binding unavailable")
            db.security_event(c, tenant["id"], None, row["id"], "legacy.reconciled")
        else:
            commission(c, tenant["id"], args.employees)
