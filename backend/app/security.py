import base64
import json
import time
from contextlib import contextmanager
from uuid import UUID

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from . import db
from .services import supa


def verified_session(
    auth: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False)),
):
    if not auth:
        raise HTTPException(401, "Sign in required")
    token = auth.credentials
    identity = supa("/auth/v1/user", admin=False, bearer=token).json()
    return provider_claims(token, identity)


def provider_claims(token, identity):
    # Only accept tokens verified or returned directly by this project's Auth service.
    try:
        payload = token.split(".")[1]
        claims = json.loads(
            base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))
        )
        if claims["sub"] != identity["id"]:
            raise ValueError()
        return {
            "uid": UUID(identity["id"]),
            "sid": UUID(claims["session_id"]),
            "aal": claims["aal"],
            "amr": claims.get("amr", []),
        }
    except (ValueError, KeyError, IndexError, TypeError):
        raise HTTPException(401, "Please sign in again")


def live_profile(c, session, *, fresh=False, lock=False):
    methods = {
        a["method"]: a["timestamp"]
        for a in session["amr"]
        if isinstance(a, dict) and "method" in a and "timestamp" in a
    }
    if session["aal"] != "aal2" or "password" not in methods or "totp" not in methods:
        raise HTTPException(
            403, "Sign in with your employee ID and verify your authenticator"
        )
    if fresh and not 0 <= time.time() - methods["totp"] <= 600:
        raise HTTPException(403, "Verify your authenticator again to continue")
    user = db.one(
        c,
        """
        select p.id,p.org,p.employee_id,e.full_name,e.department,p.role,p.status,p.email,
               p.employee_directory_id,p.bound_factor,s.factor_id
        from concordat.profiles p join concordat.employee_directory e on (p.org,p.employee_directory_id)=(e.org,e.id)
        join concordat.organizations o on o.id=p.org and o.active
        join auth.users u on u.id=p.id and lower(u.email)=e.corporate_email and u.email_confirmed_at is not null
        join auth.sessions s on s.id=:sid and s.user_id=p.id and s.created_at>p.session_cutoff
        join concordat.screened_sessions checked on checked.session_id=s.id and checked.profile_id=p.id
        join auth.mfa_factors f on f.id=s.factor_id and f.user_id=p.id and f.status='verified' and f.factor_type='totp'
        where p.id=:uid and p.status in ('APPROVED','PENDING_ACTIVATION') and e.employment_status='active'
          and p.invitation_accepted_at is not null and p.email=e.corporate_email and p.role=any(e.eligible_roles) and e.joining_date<=current_date
          and (u.banned_until is null or u.banned_until<=now()) and s.aal='aal2'
          and (s.not_after is null or s.not_after>now()) and s.created_at>now()-interval '12 hours'
          and (p.bound_factor=f.id or (p.bound_factor is null and p.status='PENDING_ACTIVATION'))
        """
        + (" for update of p" if lock else ""),
        uid=session["uid"],
        sid=session["sid"],
    )
    if not user:
        raise HTTPException(
            403, "Workspace access unavailable. Contact your administrator."
        )
    if user["status"] == "PENDING_ACTIVATION":
        if not lock:
            return live_profile(c, session, fresh=fresh, lock=True)
        db.one(
            c,
            """update concordat.profiles set status='APPROVED',bound_factor=:factor,activated_at=now(),updated_at=now()
                     where id=:uid returning id""",
            uid=user["id"],
            factor=user["factor_id"],
        )
        db.security_event(
            c,
            user["org"],
            user["id"],
            user["employee_directory_id"],
            "account.activated",
        )
        user["status"] = "APPROVED"
    return {k: v for k, v in user.items() if k not in ("bound_factor", "factor_id")}


class Actor(dict):
    """Private request evidence stays outside the serializable profile mapping."""

    def __init__(self, user, session):
        super().__init__(user)
        self.session = session


@contextmanager
def authorized_write(user, *roles):
    with db.engine().begin() as c:
        authorize(live_profile(c, user.session, lock=True), roles)
        yield c


def profile(session=Depends(verified_session)):
    try:
        with db.engine().begin() as c:
            return Actor(live_profile(c, session), session)
    except HTTPException:
        with db.engine().begin() as c:
            row = db.one(
                c,
                "select org,employee_directory_id from concordat.profiles where id=:uid",
                uid=session["uid"],
            )
            db.security_event(
                c,
                row["org"] if row else None,
                session["uid"] if row else None,
                row["employee_directory_id"] if row else None,
                "session.denied",
            )
        raise


def authorize(user, roles):
    if user["status"] != "APPROVED" or user["role"] not in roles:
        if isinstance(user, Actor):
            with db.engine().begin() as c:
                db.security_event(
                    c,
                    user["org"],
                    user["id"],
                    user["employee_directory_id"],
                    "authorization.denied",
                )
        raise HTTPException(403, "Insufficient access")
    return user


def require(*roles):
    def check(user=Depends(profile)):
        return authorize(user, roles)

    return check


analyst = require("analyst")
manager = require("operations_manager")
admin = require("administrator")
desk = require("analyst", "operations_manager")
approved = require("analyst", "operations_manager", "administrator")


def require_current_maker(c, user, proposal):
    if not db.one(
        c,
        """select id from concordat.current_analysts
            where org=:org and id=:maker and access_version=:version for share""",
        org=user["org"],
        maker=proposal["maker"],
        version=proposal["maker_version"],
    ):
        raise HTTPException(
            409,
            "Maker access changed. Return this proposal for a new independent review.",
        )
