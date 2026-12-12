"""Commission the synthetic hosted demo roster and two administrator seats.

This utility changes a hosted database. It requires --confirm-hosted and an
explicit HTTPS workforce callback. It preserves existing Auth UUIDs, imports
the HR directory, reconciles only the two named pre-existing demo identities,
and sends recovery emails without printing addresses or credentials.
"""

import argparse
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.app import db
from backend.app.services import supa
from backend.app.settings import settings

ADMINS = ("NB-ADM-001", "NB-ADM-002")
REASON = "Hosted demo bootstrap; independent MFA enrollment required"


def hosted_only(confirm, callback):
    if not confirm:
        raise SystemExit("Refusing to change a hosted database without --confirm-hosted")
    host = urlparse(callback).hostname or ""
    if urlparse(callback).scheme != "https" or host in {"localhost", "127.0.0.1", "::1"}:
        raise SystemExit("WORKFORCE_CALLBACK must be an HTTPS public callback")
    if urlparse(str(settings().supabase_url)).hostname in {
        "localhost",
        "127.0.0.1",
        "::1",
    }:
        raise SystemExit("This utility requires the hosted Supabase project")


def load_roster(path):
    with open(path, encoding="utf-8-sig") as source:
        rows = json.load(source)
    if not isinstance(rows, list) or not rows:
        raise SystemExit("Expected a non-empty JSON roster")
    for key in ("employee_id", "corporate_email"):
        values = {row[key].strip().casefold() for row in rows}
        if "" in values or len(values) != len(rows):
            raise SystemExit(f"Missing or duplicate {key} in roster")
    present = {row["employee_id"].strip().upper() for row in rows}
    if not set(ADMINS).issubset(present):
        raise SystemExit("Roster must contain both NB-ADM-001 and NB-ADM-002")
    return rows


def import_row(c, org, row):
    number = row["employee_id"].strip().upper()
    values = {
        "employee_id": number,
        "full_name": row["full_name"].strip(),
        "corporate_email": row["corporate_email"].strip().lower(),
        "department": row["department"].strip(),
        "designation": row["designation"].strip(),
        "employment_status": row["employment_status"].strip(),
        "joining_date": row["joining_date"].strip(),
        "eligible_roles": [
            value.strip()
            for value in row["eligible_roles"].split("|")
            if value.strip()
        ],
        "org": org,
    }
    current = db.one(
        c,
        "select * from concordat.employee_directory where org=:org and employee_id=:employee_id for update",
        org=org,
        employee_id=number,
    )
    if current:
        same = all(
            current[key] == values[key]
            for key in (
                "full_name",
                "corporate_email",
                "department",
                "designation",
                "employment_status",
                "eligible_roles",
            )
        ) and current["joining_date"].isoformat() == values["joining_date"]
        if not same:
            db.one(
                c,
                """update concordat.employee_directory set full_name=:full_name,corporate_email=:corporate_email,
                department=:department,designation=:designation,employment_status=:employment_status,
                joining_date=cast(:joining_date as date),eligible_roles=cast(:eligible_roles as text[])
                where org=:org and employee_id=:employee_id returning id""",
                **values,
            )
        return current["id"]
    return db.one(
        c,
        """insert into concordat.employee_directory(org,employee_id,full_name,corporate_email,department,
        designation,employment_status,joining_date,eligible_roles)
        values(:org,:employee_id,:full_name,:corporate_email,:department,:designation,:employment_status,
        cast(:joining_date as date),cast(:eligible_roles as text[])) returning id""",
        **values,
    )["id"]


def reconcile_admin(c, org, directory):
    email = directory["corporate_email"]
    user = db.one(
        c,
        "select id,email,email_confirmed_at from auth.users where lower(email)=:email",
        email=email,
    )
    if not user:
        raise SystemExit("A commissioned administrator has no pre-existing Auth user")
    uid = user["id"]
    other = db.one(
        c,
        "select id from concordat.profiles where lower(email)=:email and id<>:uid",
        email=email,
        uid=uid,
    )
    if other:
        raise SystemExit("Another profile already owns a commissioned mailbox")
    profile = db.one(
        c,
        "select id,org,status,employee_directory_id from concordat.profiles where id=:uid for update",
        uid=uid,
    )
    if profile and profile["employee_directory_id"] == directory["id"]:
        if profile["status"] not in ("PENDING_ACTIVATION", "APPROVED"):
            raise SystemExit("A commissioned administrator is not activatable")
    elif profile:
        if profile["employee_directory_id"] is not None or profile["status"] != "QUARANTINED":
            raise SystemExit("A commissioned administrator has conflicting profile state")
        db.one(
            c,
            """update concordat.profiles set org=:org,employee_directory_id=:directory,employee_id=:number,
            full_name=:full_name,email=:email,department=:department,requested_role='administrator',
            role='administrator',status='PENDING_ACTIVATION',access_version=access_version+1,
            session_cutoff=clock_timestamp(),bound_factor=null,invitation_accepted_at=now(),
            access_granted_at=now(),activated_at=null,provisioned_by=null,approved_by=null,
            status_reason=:reason,updated_at=now() where id=:uid returning id""",
            org=org,
            directory=directory["id"],
            number=directory["employee_id"],
            full_name=directory["full_name"],
            email=email,
            department=directory["department"],
            reason=REASON,
            uid=uid,
        )
        db.security_event(
            c, org, None, directory["id"], "identity.reconciled", REASON
        )
    else:
        db.one(
            c,
            """insert into concordat.profiles(id,org,employee_directory_id,employee_id,full_name,email,
            department,requested_role,role,status,invitation_accepted_at,access_granted_at,
            status_reason,updated_at)
            values(:uid,:org,:directory,:number,:full_name,:email,:department,'administrator',
            'administrator','PENDING_ACTIVATION',now(),now(),:reason,now()) returning id""",
            uid=uid,
            org=org,
            directory=directory["id"],
            number=directory["employee_id"],
            full_name=directory["full_name"],
            email=email,
            department=directory["department"],
            reason=REASON,
        )
        db.security_event(
            c, org, None, directory["id"], "identity.reconciled", REASON
        )
    return uid, not bool(user["email_confirmed_at"])


def commission(c, org, rows):
    directories = {}
    for row in rows:
        directories[row["employee_id"].strip().upper()] = import_row(c, org, row)
    uids = {}
    unconfirmed = []
    admin_directories = {}
    for number in ADMINS:
        directory = db.one(
            c,
            """select id,employee_id,full_name,corporate_email,department from concordat.employee_directory
            where org=:org and employee_id=:number and employment_status='active'
            and 'administrator'=any(eligible_roles) and joining_date<=current_date for update""",
            org=org,
            number=number,
        )
        if not directory:
            raise SystemExit("An administrator directory record is ineligible")
        uid, needs_confirmation = reconcile_admin(c, org, directory)
        uids[number] = uid
        admin_directories[number] = directory
        if needs_confirmation:
            unconfirmed.append(uid)
    seats = db.rows(
        c,
        """select b.seat,e.employee_id from concordat.bootstrap_seats b
        join concordat.employee_directory e on e.id=b.employee where b.org=:org order by b.seat""",
        org=org,
    )
    if seats:
        if [row["employee_id"] for row in seats] != list(ADMINS):
            raise SystemExit("Bootstrap has already closed for another roster")
    else:
        for seat, number in enumerate(ADMINS, 1):
            db.one(
                c,
                "insert into concordat.bootstrap_seats(org,seat,employee) values(:org,:seat,:employee) returning seat",
                org=org,
                seat=seat,
                employee=directories[number],
            )
    for number in ADMINS:
        job = db.one(
            c,
            "select id,auth_uid,state from concordat.provisioning_jobs where bootstrap_employee=:employee for update",
            employee=directories[number],
        )
        if not job:
            db.one(
                c,
                """insert into concordat.provisioning_jobs(org,employee,bootstrap_employee,auth_uid,state,updated_at)
                values(:org,:employee,:employee,:uid,'done',now()) returning id""",
                org=org,
                employee=directories[number],
                uid=uids[number],
            )
            db.security_event(
                c,
                org,
                None,
                directories[number],
                "bootstrap.seat_commissioned",
                REASON,
            )
        elif job["auth_uid"] != uids[number] or job["state"] != "done":
            db.one(
                c,
                """update concordat.provisioning_jobs set auth_uid=:uid,state='done',error_code=null,updated_at=now()
                where id=:id returning id""",
                uid=uids[number],
                id=job["id"],
            )
    return directories, uids, unconfirmed, admin_directories


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--org", default="NIXA")
    parser.add_argument("--roster", default="data/employee_roster.json")
    parser.add_argument("--confirm-hosted", action="store_true")
    parser.add_argument("--send-recovery", action="store_true")
    args = parser.parse_args()
    cfg = settings()
    hosted_only(args.confirm_hosted, cfg.workforce_callback)
    rows = load_roster(Path(args.roster))
    with db.engine().begin() as c:
        organization = db.one(
            c,
            "select id,code from concordat.organizations where code=:code and active for update",
            code=args.org.strip().upper(),
        )
        if not organization:
            raise SystemExit("Unknown or inactive organization")
        directories, uids, unconfirmed, admin_directories = commission(
            c, organization["id"], rows
        )
    for uid in unconfirmed:
        supa(
            "/auth/v1/admin/users/" + str(uid),
            "PUT",
            json={"email_confirm": True},
        )
    with db.engine().connect() as c:
        for number in ADMINS:
            confirmed = db.one(
                c,
                "select email_confirmed_at from auth.users where id=:uid",
                uid=uids[number],
            )
            if not confirmed or not confirmed["email_confirmed_at"]:
                raise SystemExit("Provider confirmation could not be completed")
    if args.send_recovery:
        for number in ADMINS:
            directory = admin_directories[number]
            try:
                supa(
                    "/auth/v1/recover",
                    "POST",
                    admin=False,
                    json={"email": directory["corporate_email"]},
                    params={"redirect_to": settings().workforce_callback},
                )
            except Exception:
                with db.engine().begin() as c:
                    db.security_event(
                        c,
                        organization["id"],
                        None,
                        directory["id"],
                        "recovery.delivery_failed",
                        "Hosted demo activation",
                    )
                raise SystemExit(
                    "Recovery delivery failed for a commissioned administrator"
                ) from None
            with db.engine().begin() as c:
                db.security_event(
                    c,
                    organization["id"],
                    None,
                    directory["id"],
                    "recovery.requested",
                    "Hosted demo activation",
                )
    print(
        "Commissioned "
        + organization["code"]
        + ": "
        + str(len(directories))
        + " directory records, 2 bootstrap administrator seats"
    )
    print(
        "Administrators: "
        + ", ".join(ADMINS)
        + (", recovery emails requested" if args.send_recovery else "")
    )
    print("First sign-in requires password verification and TOTP enrollment.")
