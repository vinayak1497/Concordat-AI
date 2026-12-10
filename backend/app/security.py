from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from . import db
from .services import supa
from .settings import settings


def profile(auth: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False))):
    if not auth:
        raise HTTPException(401, "Sign in required")
    # GoTrue verifies the signature, expiry, issuer and project identity on every request.
    identity = supa("/auth/v1/user", admin=False, bearer=auth.credentials).json()
    with db.engine().begin() as c:
        user = db.one(
            c, "select * from concordat.profiles where id=:id", id=identity["id"]
        )
        allowed = settings().bootstrap_admin_email.strip().lower()
        if (
            user
            and user["status"] == "PENDING"
            and allowed
            and identity.get("email_confirmed_at")
            and identity["email"].lower() == allowed
            and user["email"].lower() == allowed
        ):
            db.one(c, "select pg_advisory_xact_lock(77291002)")
            prior = db.one(
                c,
                "select id from concordat.events where event='administrator.bootstrapped' limit 1",
            )
            if not prior:
                user = db.one(
                    c,
                    "update concordat.profiles set role='administrator',status='APPROVED' where id=:id returning *",
                    id=user["id"],
                )
                db.event(c, user, "administrator.bootstrapped", user["id"])
    if not user:
        raise HTTPException(403, "Registration required")
    return user


def authorize(user, roles):
    if user["status"] != "APPROVED" or user["role"] not in roles:
        raise HTTPException(
            403, "Access requires an approved account with the appropriate role"
        )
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
