"""Workforce access. Ordinary browser roles have no direct database grants."""

from contextlib import contextmanager
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, SecretStr

from . import db
from .db import security_event as audit
from .security import admin, authorize, live_profile, verified_session, provider_claims
from .passwords import screen
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from .services import supa
from .settings import settings

router = APIRouter()
Role = Literal["analyst", "operations_manager", "administrator"]
Action = Literal["provision", "role_change", "reactivate", "sensitive_recovery"]


class EmployeeLogin(BaseModel):
    employee_id: str = Field(min_length=1, max_length=40)


class Login(EmployeeLogin):
    password: SecretStr


class Note(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    reason: str = Field(min_length=5, max_length=500)


class Submission(Note):
    employee: UUID
    action: Action
    role: Role


class Review(Note):
    accept: bool


def email_for(employee):
    with db.engine().connect() as c:
        row = db.one(
            c,
            """select e.corporate_email from concordat.employee_directory e
            join concordat.organizations o on o.id=e.org and o.active
            join concordat.profiles p on p.employee_directory_id=e.id and p.email=e.corporate_email
            join auth.users u on u.id=p.id and lower(u.email)=e.corporate_email
            where o.code=:code and e.employee_id=:employee and e.employment_status='active' and e.joining_date<=current_date
            and p.invitation_accepted_at is not null and p.status in ('APPROVED','PENDING_ACTIVATION') and p.role=any(e.eligible_roles)""",
            code=settings().workforce_org_code,
            employee=employee.upper().strip(),
        )
        return row["corporate_email"] if row else None


class AcceptInvite(BaseModel):
    token_hash: SecretStr


@router.post("/auth/accept-invite")
def accept_invite(body: AcceptInvite):
    # Only a provider-verified invitation proves this onboarding step.
    tokens = supa(
        "/auth/v1/verify",
        "POST",
        admin=False,
        json={"type": "invite", "token_hash": body.token_hash.get_secret_value()},
    ).json()
    with db.engine().begin() as c:
        p = db.one(
            c,
            """update concordat.profiles p set invitation_accepted_at=clock_timestamp(),updated_at=now()
            from concordat.employee_directory e,concordat.organizations o,concordat.provisioning_jobs j
            where p.id=:uid and e.id=p.employee_directory_id and e.org=p.org and o.id=p.org and o.active
            and p.status='PENDING_ACTIVATION' and p.invitation_accepted_at is null
            and j.updated_at>=p.access_granted_at and j.updated_at>now()-interval '30 minutes'
            and j.auth_uid=p.id and j.employee=e.id and j.state='done' and p.role=any(e.eligible_roles)
            and e.employment_status='active' and e.corporate_email=lower(:email)
            returning p.org,p.employee_directory_id""",
            uid=tokens["user"]["id"],
            email=tokens["user"]["email"],
        )
        if not p:
            raise HTTPException(
                403, "Invitation unavailable. Contact your administrator."
            )
        audit(c, p["org"], None, p["employee_directory_id"], "invitation.accepted")
    return JSONResponse(
        {k: tokens[k] for k in ("access_token", "refresh_token")},
        headers={"Cache-Control": "no-store"},
    )


@router.post("/auth/login")
def login(body: Login):
    email = email_for(body.employee_id)
    try:
        data = supa(
            "/auth/v1/token?grant_type=password",
            "POST",
            admin=False,
            json={
                "email": email or "unassigned@invalid.invalid",
                "password": body.password.get_secret_value(),
            },
        ).json()
    except HTTPException as exc:
        if exc.status_code != 401:
            raise HTTPException(
                503, "Sign-in service unavailable. Try again shortly."
            ) from None
        data = {}
    success = bool(email and data.get("access_token"))
    if success:
        screen(body.password.get_secret_value())
        session = provider_claims(data["access_token"], data["user"])
    with db.engine().begin() as c:
        if success:
            checked = db.one(
                c,
                """insert into concordat.screened_sessions(session_id,profile_id)
                select s.id,p.id from auth.sessions s join concordat.profiles p on p.id=s.user_id
                where s.id=:sid and p.id=:uid and p.email=:email and s.created_at>p.session_cutoff
                and p.status in ('APPROVED','PENDING_ACTIVATION') returning session_id""",
                sid=session["sid"],
                uid=session["uid"],
                email=email,
            )
            success = bool(checked)
        target = (
            db.one(
                c,
                "select id,org from concordat.employee_directory where corporate_email=:email",
                email=email,
            )
            if email
            else None
        )
        audit(
            c,
            target["org"] if target else None,
            None,
            target["id"] if target else None,
            "password.accepted" if success else "password.denied",
        )
    if not success:
        raise HTTPException(401, "Unable to sign in with those credentials")
    return JSONResponse(
        {k: data[k] for k in ("access_token", "refresh_token")},
        headers={"Cache-Control": "no-store"},
    )


@router.post("/auth/recover", status_code=202)
def recover(body: EmployeeLogin, tasks: BackgroundTasks):
    email = email_for(body.employee_id)
    if email:
        tasks.add_task(send_recovery, email)
    return {"message": "If eligible, you will receive a recovery email."}


def send_recovery(email):
    try:
        supa(
            "/auth/v1/recover",
            "POST",
            admin=False,
            json={"email": email},
            params={"redirect_to": settings().workforce_callback},
        )
    except HTTPException:
        with db.engine().begin() as c:
            row = db.one(
                c,
                "select org,id from concordat.employee_directory where corporate_email=:e",
                e=email,
            )
            if row:
                audit(c, row["org"], None, row["id"], "recovery.delivery_failed")


@contextmanager
def transaction(session, event, target):
    actor = None
    try:
        with db.engine().begin() as c:
            # Serialize IAM operations within an organization, then revalidate under the lock.
            org = db.one(
                c,
                "select o.id from concordat.organizations o join concordat.profiles p on p.org=o.id where p.id=:id for update of o",
                id=session["uid"],
            )
            if not org:
                raise HTTPException(403, "Access unavailable")
            actor = live_profile(c, session, fresh=True, lock=True)
            authorize(actor, ["administrator"])
            yield c, actor
    except HTTPException as exc:
        if actor:
            with db.engine().begin() as c:
                audit(
                    c,
                    actor["org"],
                    actor["id"],
                    target,
                    event + ".denied",
                    str(exc.status_code),
                )
        raise


def employee(c, org, target):
    e = db.one(
        c,
        """select e.*,p.id as profile,p.status,p.role,p.bound_factor,coalesce(p.access_version,0) as profile_version,
                      e.joining_date<=current_date as joined from concordat.employee_directory e
                      left join concordat.profiles p on p.employee_directory_id=e.id where e.org=:org and e.id=:id for update of e""",
        org=org,
        id=target,
    )
    if not e:
        raise HTTPException(404, "Employee unavailable")
    if e["profile"]:
        current = db.one(
            c,
            "select status,role,bound_factor,access_version as profile_version from concordat.profiles where id=:id for update",
            id=e["profile"],
        )
        e.update(current)
    return e


def eligible(e, action, role):
    if (
        not e["joined"]
        or e["employment_status"] != "active"
        or role not in e["eligible_roles"]
    ):
        raise HTTPException(409, "HR eligibility has changed")
    valid = {
        "provision": e["profile"] is None,
        "role_change": e["status"] in ("APPROVED", "SUSPENDED") and e["role"] != role,
        "reactivate": e["status"] in ("REVOKED", "SUSPENDED") and e["role"] == role,
        "sensitive_recovery": e["status"] in ("APPROVED", "SUSPENDED")
        and e["role"] == role,
    }
    if not valid[action]:
        raise HTTPException(409, "Request conflicts with current access")


def expire(c, org):
    rows = db.rows(
        c,
        """update concordat.access_requests set decision='expired',reviewed_at=now()
                         where org=:org and decision='pending' and expires_at<=now() returning employee""",
        org=org,
    )
    for row in rows:
        audit(c, org, None, row["employee"], "request.expired")


@router.get("/iam")
def dashboard(
    q: str = Query("", max_length=120),
    department: str = Query("", max_length=120),
    designation: str = Query("", max_length=120),
    employment: str = Query("", max_length=20),
    access: str = Query("", max_length=20),
    offset: int = Query(0, ge=0),
    user=Depends(admin),
):
    with db.engine().begin() as c:
        org = user["org"]
        expire(c, org)
        employees = db.rows(
            c,
            """select e.id,e.employee_id,e.full_name,e.corporate_email,e.department,e.designation,e.employment_status,e.eligible_roles,
            p.status,p.role,p.access_granted_at,p.activated_at,p.invitation_accepted_at,
            coalesce(p.status,'NOT_PROVISIONED') as access_status,
            u.last_sign_in_at,
            exists(select 1 from auth.mfa_factors f where f.user_id=p.id and f.factor_type='totp' and f.status='verified') as mfa_enrolled
            from concordat.employee_directory e left join concordat.profiles p on p.employee_directory_id=e.id
            left join auth.users u on u.id=p.id
            where e.org=:org and (e.employee_id ilike :q or e.full_name ilike :q or e.corporate_email ilike :q)
            and (:department='' or e.department=:department)
            and (:designation='' or e.designation=:designation)
            and (:employment='' or e.employment_status=:employment)
            and (:access='' or coalesce(p.status,'NOT_PROVISIONED')=:access)
            order by e.employee_id limit 100 offset :offset""",
            org=org,
            offset=offset,
            q="%" + q + "%",
            department=department.strip(),
            designation=designation.strip(),
            employment=employment.strip(),
            access=access.strip().upper(),
        )
        facets = {
            "departments": [
                row["department"]
                for row in db.rows(
                    c,
                    "select distinct department from concordat.employee_directory where org=:org order by department",
                    org=org,
                )
            ],
            "designations": [
                row["designation"]
                for row in db.rows(
                    c,
                    "select distinct designation from concordat.employee_directory where org=:org order by designation",
                    org=org,
                )
            ],
        }
        requests = db.rows(
            c,
            """select r.*,e.employee_id,e.full_name,p.employee_id as maker_number,k.employee_id as checker_number,j.state as execution,j.error_code
            from concordat.access_requests r join concordat.employee_directory e on e.id=r.employee
            join concordat.profiles p on p.id=r.maker left join concordat.profiles k on k.id=r.checker left join concordat.provisioning_jobs j on j.request=r.id
            where r.org=:org order by r.created_at desc limit 200""",
            org=org,
        )
        exceptions = db.rows(
            c,
            """select j.id,e.employee_id,e.full_name,j.state,j.error_code,j.updated_at,e.employment_status,
            case when j.state='exception' then j.error_code when j.state='done' then 'invite_expired' else 'execution_pending' end as issue
            from concordat.provisioning_jobs j join concordat.employee_directory e on e.id=j.employee
            left join concordat.profiles p on p.id=j.auth_uid
            where j.org=:org and (j.state in ('exception','queued','sending') or
            (p.status='PENDING_ACTIVATION' and p.invitation_accepted_at is null and j.updated_at<now()-interval '30 minutes'))
            order by j.updated_at desc limit 100""",
            org=org,
        )
        quarantine = db.rows(
            c,
            """select employee_id,full_name,status_reason from concordat.profiles
            where org=:org and status='QUARANTINED' order by created_at limit 100""",
            org=org,
        )
    return {
        "employees": employees,
        "facets": facets,
        "requests": requests,
        "exceptions": exceptions,
        "quarantine": quarantine,
    }


@router.post("/iam/jobs/{id}/retry")
def retry(id: UUID, body: Note, session=Depends(verified_session)):
    with transaction(session, "retry", id) as (c, u):
        j = db.one(
            c,
            """select * from concordat.provisioning_jobs where id=:id and org=:org and state='exception'
            and error_code in ('delivery_requires_review','resend_requires_review','factor_reset_unavailable')
            and updated_at<now()-interval '1 minute' for update""",
            id=id,
            org=u["org"],
        )
        if not j or j["employee"] == u["employee_directory_id"]:
            raise HTTPException(
                409, "Retry unavailable. Review the HR and approval records."
            )
        db.one(
            c,
            "update concordat.provisioning_jobs set state='queued',attempts=0,error_code=null,updated_at=now() where id=:id returning id",
            id=id,
        )
        audit(
            c,
            u["org"],
            u["id"],
            j["employee"],
            "execution.retry_requested",
            body.reason,
        )
        return {"state": "queued"}


@router.post("/iam/requests", status_code=201)
def submit(body: Submission, session=Depends(verified_session)):
    with transaction(session, "request", body.employee) as (c, u):
        e = employee(c, u["org"], body.employee)
        if e["profile"] == u["id"]:
            raise HTTPException(
                403, "An administrator cannot target their own identity"
            )
        eligible(e, body.action, body.role)
        expire(c, u["org"])
        pending = db.one(
            c,
            """select 1 from concordat.access_requests r left join concordat.provisioning_jobs j on r.id=j.request
            where r.employee=:id and (r.decision='pending' or j.state in ('queued','sending')) limit 1""",
            id=e["id"],
        )
        if pending:
            raise HTTPException(409, "An access request is already open")
        row = db.one(
            c,
            """insert into concordat.access_requests(org,employee,action,requested_role,reason,employee_version,profile_version,maker)
            values(:org,:employee,:action,:role,:reason,:ev,:pv,:maker) returning id""",
            org=u["org"],
            maker=u["id"],
            ev=e["version"],
            pv=e["profile_version"],
            **body.model_dump(),
        )
        audit(c, u["org"], u["id"], e["id"], "request.submitted", body.reason)
        return row


@router.post("/iam/requests/{id}/review")
def review(id: UUID, body: Review, session=Depends(verified_session)):
    with transaction(session, "review", id) as (c, u):
        r = db.one(
            c,
            """select * from concordat.access_requests where org=:org and id=:id
            and decision='pending' and expires_at>now() for update""",
            org=u["org"],
            id=id,
        )
        if not r:
            raise HTTPException(409, "Request unavailable or already decided")
        e = employee(c, u["org"], r["employee"])
        if u["id"] in (r["maker"], e["profile"]):
            raise HTTPException(403, "Independent checker required")
        if body.accept:
            eligible(e, r["action"], r["requested_role"])
            if (e["version"], e["profile_version"]) != (
                r["employee_version"],
                r["profile_version"],
            ) or not db.one(
                c,
                "select id from concordat.viable_admins join concordat.profiles using(id,org) where org=:org and id=:id and access_version=:version",
                version=r["maker_version"],
                org=u["org"],
                id=r["maker"],
            ):
                raise HTTPException(409, "Approval is stale")
        decision = "approved" if body.accept else "rejected"
        db.one(
            c,
            """update concordat.access_requests set decision=:decision,checker=:uid,review_note=:note,reviewed_at=now()
                     where id=:id returning id""",
            decision=decision,
            uid=u["id"],
            note=body.reason,
            id=id,
        )
        if body.accept:
            db.one(
                c,
                "insert into concordat.provisioning_jobs(org,employee,request) values(:org,:e,:id) returning id",
                org=u["org"],
                e=e["id"],
                id=id,
            )
        audit(c, u["org"], u["id"], e["id"], "request." + decision, body.reason)
        return {"decision": decision}


@router.post("/iam/employees/{id}/suspend")
def suspend(id: UUID, body: Note, session=Depends(verified_session)):
    with transaction(session, "suspend", id) as (c, u):
        e = employee(c, u["org"], id)
        if (
            not e["profile"]
            or u["id"] == e["profile"]
            or e["status"] not in ("APPROVED", "PENDING_ACTIVATION")
        ):
            raise HTTPException(409, "Select another provisioned employee")
        db.one(
            c,
            """update concordat.profiles set status='SUSPENDED',session_cutoff=clock_timestamp(),
            access_version=access_version+1,status_reason=:reason,updated_at=now() where id=:id returning id""",
            id=e["profile"],
            reason=body.reason,
        )

        db.rows(
            c,
            "update concordat.access_requests set decision='cancelled',reviewed_at=now() where employee=:e and decision='pending' returning id",
            e=id,
        )
        audit(c, u["org"], u["id"], id, "account.suspended", body.reason)
        return {"status": "SUSPENDED"}


@router.get("/iam/audit")
def security_audit(user=Depends(admin)):
    with db.engine().connect() as c:
        return db.rows(
            c,
            "select id,event,actor,actor_role,target,reason,created_at,correlation_id from concordat.security_events where org=:org order by id desc limit 200",
            org=user["org"],
        )


@router.post("/iam/requests/{id}/cancel")
def cancel(id: UUID, body: Note, session=Depends(verified_session)):
    with transaction(session, "cancel", id) as (c, u):
        row = db.one(
            c,
            """update concordat.access_requests set decision='cancelled',reviewed_at=now(),review_note=:reason
            where org=:org and id=:id and maker=:uid and decision='pending' returning employee""",
            id=id,
            uid=u["id"],
            org=u["org"],
            reason=body.reason,
        )
        if not row:
            raise HTTPException(409, "Pending request unavailable")
        audit(c, u["org"], u["id"], row["employee"], "request.cancelled", body.reason)
        return {"decision": "cancelled"}


@router.post("/iam/employees/{id}/resend")
def resend_invitation(id: UUID, body: Note, session=Depends(verified_session)):
    with transaction(session, "invitation.resend", id) as (c, u):
        e = employee(c, u["org"], id)
        if e["profile"] == u["id"] or e["status"] != "PENDING_ACTIVATION":
            raise HTTPException(409, "Pending employee invitation required")
        job = db.one(
            c,
            """update concordat.provisioning_jobs j set state='queued',updated_at=now(),error_code=null
            from concordat.profiles p,auth.users a
            where j.org=:org and j.employee=:e and j.auth_uid=p.id and a.id=p.id
            and j.updated_at<now()-interval '1 minute' and j.state in ('done','exception')
            and p.invitation_accepted_at is null and a.email_confirmed_at is null returning j.id""",
            org=u["org"],
            e=id,
        )
        if not job:
            raise HTTPException(
                409, "Invitation already accepted, recently sent or unavailable"
            )
        audit(c, u["org"], u["id"], id, "invitation.resend_requested", body.reason)
        return {"state": "queued"}


@router.get("/auth/session")
def onboarding_session(session=Depends(verified_session)):
    if not any(item.get("method") == "password" for item in session["amr"]):
        raise HTTPException(403, "Sign in with your employee ID and password")
    with db.engine().connect() as c:
        row = db.one(
            c,
            """select p.bound_factor,f.id as available from concordat.profiles p
            join concordat.employee_directory e on e.id=p.employee_directory_id and e.org=p.org
            join concordat.organizations o on o.id=p.org and o.active
            join auth.users u on u.id=p.id and lower(u.email)=e.corporate_email and u.email_confirmed_at is not null
            join auth.sessions s on s.user_id=p.id and s.id=:sid and s.created_at>p.session_cutoff
            join concordat.screened_sessions checked on checked.session_id=s.id and checked.profile_id=p.id
            left join auth.mfa_factors f on f.id=p.bound_factor and f.user_id=p.id and f.status='verified'
            where p.id=:uid and p.invitation_accepted_at is not null and p.email=e.corporate_email and e.joining_date<=current_date
            and e.employment_status='active' and p.role=any(e.eligible_roles) and p.status in ('PENDING_ACTIVATION','APPROVED')
            and (u.banned_until is null or u.banned_until<=now())""",
            uid=session["uid"],
            sid=session["sid"],
        )
    if not row or (row["bound_factor"] and not row["available"]):
        raise HTTPException(
            403,
            "Contact your administrator to review access or recover your authenticator",
        )
    return {"factor_id": row["bound_factor"]}


class PasswordChange(BaseModel):
    password: SecretStr


@router.post("/auth/password")
def set_password(
    body: PasswordChange, auth: HTTPAuthorizationCredentials = Depends(HTTPBearer())
):
    session = verified_session(auth)
    with db.engine().connect() as c:
        employee = db.one(
            c,
            """select p.org,p.employee_directory_id,p.bound_factor from concordat.profiles p
            join concordat.employee_directory e on e.id=p.employee_directory_id
            join concordat.organizations o on o.id=p.org and o.active
            join auth.sessions s on s.user_id=p.id and s.id=:sid and s.created_at>p.session_cutoff
            join auth.users u on u.id=p.id and lower(u.email)=e.corporate_email and u.email_confirmed_at is not null
            where p.id=:uid and p.invitation_accepted_at is not null and p.status in ('APPROVED','PENDING_ACTIVATION')
            and e.employment_status='active' and e.joining_date<=current_date and p.role=any(e.eligible_roles)
            and (p.bound_factor is null or (s.aal='aal2' and s.factor_id=p.bound_factor and exists
            (select 1 from auth.mfa_factors f where f.id=p.bound_factor and f.user_id=p.id and f.status='verified')))""",
            uid=session["uid"],
            sid=session["sid"],
        )
    if not employee or (employee["bound_factor"] and session["aal"] != "aal2"):
        raise HTTPException(
            403, "Verify your authenticator or contact your administrator."
        )
    password = body.password.get_secret_value()
    screen(password)
    supa(
        "/auth/v1/user",
        "PUT",
        admin=False,
        bearer=auth.credentials,
        json={"password": password},
    )
    with db.engine().begin() as c:
        audit(
            c,
            employee["org"],
            session["uid"],
            employee["employee_directory_id"],
            "password.changed",
        )
    return {"updated": True}
