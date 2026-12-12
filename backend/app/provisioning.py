"""Transactional worker for independently authorized identity operations."""

from fastapi import HTTPException

from . import db
from .iam import audit, eligible, employee
from .services import supa
from .settings import settings


def finish(c, job, state, error=None):
    db.one(
        c,
        """update concordat.provisioning_jobs set state=:state,error_code=:error,updated_at=now()
                where id=:id returning id""",
        state=state,
        error=error,
        id=job["id"],
    )
    audit(c, job["org"], None, job["employee"], "provisioning." + state, error)


def validate(c, job, e):
    if not job["request"]:
        eligible(e, "provision", "administrator")
        return {"action": "provision", "requested_role": "administrator"}
    r = db.one(
        c,
        """select * from concordat.access_requests where id=:id and org=:org and employee=:employee
                    and decision='approved' and expires_at>now() for share""",
        id=job["request"],
        org=job["org"],
        employee=e["id"],
    )
    if not r or (
        r["employee_version"],
        r["profile_version"] + int(job["recovery_started"]),
    ) != (e["version"], e["profile_version"]):
        raise HTTPException(409, "stale_approval")
    eligible(e, r["action"], r["requested_role"])
    admins = db.rows(
        c,
        "select id,access_version from concordat.viable_admins join concordat.profiles using(org,id) where org=:org",
        org=job["org"],
    )
    ids = {a["id"]: a["access_version"] for a in admins}
    if (
        ids.get(r["maker"]) != r["maker_version"]
        or ids.get(r["checker"]) != r["checker_version"]
        or e["profile"]
        in (
            r["maker"],
            r["checker"],
        )
    ):
        raise HTTPException(409, "independent_approval_unavailable")
    if e["profile"] in ids and len(ids) <= 2:
        raise HTTPException(409, "administrator_quorum")
    return r


def resend(c, job, e):
    pending = db.one(
        c,
        """select p.id from concordat.profiles p join auth.users u on u.id=p.id
        join concordat.organizations o on o.id=p.org and o.active
        where p.id=:uid and p.employee_directory_id=:e and p.status='PENDING_ACTIVATION'
        and p.invitation_accepted_at is null and u.email_confirmed_at is null and p.email=:email
        and lower(u.email)=p.email for share of p""",
        uid=job["auth_uid"],
        e=e["id"],
        email=e["corporate_email"],
    )
    valid = (
        pending
        and e["joined"]
        and e["employment_status"] == "active"
        and e["role"] in e["eligible_roles"]
    )
    if valid and job["request"]:
        valid = db.one(
            c,
            """select r.id from concordat.access_requests r
            join concordat.viable_admins m on m.id=r.maker join concordat.viable_admins k on k.id=r.checker
            where r.id=:r and r.org=:org and r.employee=:e and r.requested_role=:role and r.employee_version=:v
            and r.expires_at>now() and r.decision='approved' and r.action='provision'
            and exists(select 1 from concordat.profiles where id=r.maker and access_version=r.maker_version)
            and exists(select 1 from concordat.profiles where id=r.checker and access_version=r.checker_version)""",
            r=job["request"],
            org=e["org"],
            e=e["id"],
            role=e["role"],
            v=e["version"],
        )
    if not valid:
        finish(c, job, "exception", "invitation_requires_reconciliation")
        return
    try:
        info = supa(
            "/auth/v1/invite",
            "POST",
            json={"email": e["corporate_email"]},
            params={"redirect_to": settings().workforce_callback},
        ).json()
        if info.get("id") != str(pending["id"]):
            raise HTTPException(409)
    except HTTPException:
        finish(c, job, "exception", "resend_requires_review")
        return
    finish(c, job, "done")
    audit(c, e["org"], None, e["id"], "invitation.resent")


def reconcile_termination(c):
    job = db.one(
        c,
        """select d.profile,p.org,p.employee_directory_id,u.banned_until
        from concordat.auth_disablement d join concordat.profiles p on p.id=d.profile
        join auth.users u on u.id=p.id
        where p.status='REVOKED' and d.applied_until is null and d.next_attempt<=now() and d.attempts<5
        order by d.next_attempt for update of d,p skip locked limit 1""",
    )
    if not job:
        return False
    uid = job["profile"]
    if job["banned_until"] is not None:
        # A provider-side restriction owned by another operator must survive reactivation.
        db.one(
            c,
            "delete from concordat.auth_disablement where profile=:id returning profile",
            id=uid,
        )
        return True
    try:
        supa(
            "/auth/v1/admin/users/" + str(uid), "PUT", json={"ban_duration": "876000h"}
        )
    except HTTPException:
        db.one(
            c,
            """update concordat.auth_disablement set attempts=attempts+1,
            next_attempt=now()+interval '2 minutes',error_code='provider_unavailable'
            where profile=:id returning profile""",
            id=uid,
        )
        audit(
            c, job["org"], None, job["employee_directory_id"], "provider.disable_failed"
        )
        return True
    db.one(
        c,
        """update concordat.auth_disablement set applied_until=u.banned_until,error_code=null
        from auth.users u where profile=:id and u.id=profile returning profile""",
        id=uid,
    )
    audit(c, job["org"], None, job["employee_directory_id"], "provider.disabled")
    return True


def restore_provider(c, uid):
    # Only lift the exact restriction previously recorded by this worker.
    owned = db.one(
        c,
        """select d.profile from concordat.auth_disablement d join auth.users u on u.id=d.profile
        where d.profile=:id and d.applied_until=u.banned_until for update of d""",
        id=uid,
    )
    if owned:
        supa("/auth/v1/admin/users/" + str(uid), "PUT", json={"ban_duration": "none"})
    db.one(
        c,
        "delete from concordat.auth_disablement where profile=:id returning profile",
        id=uid,
    )


def run_one():
    with db.engine().begin() as c:
        if reconcile_termination(c):
            return True
        j = db.one(
            c,
            """select * from concordat.provisioning_jobs where state='queued' or
             (state='sending' and updated_at<now()-interval '2 minutes') order by updated_at for update skip locked limit 1""",
        )
        if not j:
            return False
        if not db.one(
            c,
            "select id from concordat.organizations where id=:id and active for update",
            id=j["org"],
        ):
            finish(c, j, "exception", "inactive_organization")
            return True
        e = employee(c, j["org"], j["employee"])
        if j["auth_uid"] is not None:
            resend(c, j, e)
            return True
        try:
            r = validate(c, j, e)
        except HTTPException:
            finish(c, j, "exception", "approval_or_eligibility_changed")
            return True
        if r["action"] != "provision":
            if r["action"] == "reactivate":
                try:
                    restore_provider(c, e["profile"])
                except HTTPException:
                    finish(c, j, "exception", "provider_restore_failed")
                    return True
            # Recovery discards the bound device only after the provider removes it.
            if r["action"] == "sensitive_recovery":
                if not j["recovery_started"]:
                    db.one(
                        c,
                        """update concordat.profiles set status='SUSPENDED',session_cutoff=clock_timestamp(),
                        access_version=access_version+1,status_reason='Approved authenticator recovery in progress'
                        where id=:id returning id""",
                        id=e["profile"],
                    )
                    db.one(
                        c,
                        "update concordat.provisioning_jobs set recovery_started=true where id=:id returning id",
                        id=j["id"],
                    )
                    audit(c, j["org"], None, e["id"], "recovery.started")
                    return True
                try:
                    path = "/auth/v1/admin/users/" + str(e["profile"]) + "/factors"
                    factors = supa(path).json()
                    for f in factors:
                        supa(path + "/" + str(f["id"]), "DELETE")
                except HTTPException:
                    state = "exception" if j["attempts"] >= 2 else "sending"
                    db.one(
                        c,
                        "update concordat.provisioning_jobs set attempts=attempts+1 where id=:id returning id",
                        id=j["id"],
                    )
                    finish(c, j, state, "factor_reset_unavailable")
                    return True
            db.one(
                c,
                """update concordat.profiles set role=:role,status='PENDING_ACTIVATION',
                bound_factor=case when :recovery then null else bound_factor end,
                access_version=access_version+1,session_cutoff=clock_timestamp(),updated_at=now(),
                approved_by=:checker,provisioned_by=:maker,access_granted_at=now() where id=:id returning id""",
                role=r["requested_role"],
                recovery=r["action"] == "sensitive_recovery",
                id=e["profile"],
                checker=r["checker"],
                maker=r["maker"],
            )
            finish(c, j, "done")
            return True
        if db.one(
            c,
            "select id from auth.users where lower(email)=:email",
            email=e["corporate_email"],
        ):
            finish(c, j, "exception", "existing_identity_requires_reconciliation")
            return True
        if j["attempts"] >= 3:
            finish(c, j, "exception", "delivery_requires_review")
            return True
        db.one(
            c,
            """update concordat.provisioning_jobs set state='sending',attempts=attempts+1,updated_at=now()
                    where id=:id returning id""",
            id=j["id"],
        )
    # Auth's transaction locks this job in bind_invitation, creating the profile and binding its exact Auth UUID.
    try:
        supa(
            "/auth/v1/invite",
            "POST",
            json={
                "email": e["corporate_email"],
                "data": {"workforce_invitation": str(j["id"])},
            },
            params={"redirect_to": settings().workforce_callback},
        )
    except HTTPException:
        with db.engine().begin() as c:
            audit(c, j["org"], None, e["id"], "invitation.delivery_uncertain")
    return True
