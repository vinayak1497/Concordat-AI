"""Promote a verified Supabase identity. With an empty project optionally create one privately."""

import argparse, getpass
from backend.app import db
from backend.app.settings import settings
from backend.app.services import supa


def bootstrap(email, create=False):
    email = email.strip().lower()
    if not email or "@" not in email or "." not in email.rsplit("@", 1)[1]:
        raise ValueError("A complete email address is required")
    with db.engine().begin() as c:
        db.one(c, "select pg_advisory_xact_lock(77291002)")
        existing = db.one(
            c,
            "select * from concordat.profiles where role='administrator' and status='APPROVED' limit 1",
        )
        if existing:
            if existing["email"].lower() == email:
                return "Administrator already active"
            raise ValueError(
                "Use the active administrator to approve additional accounts"
            )
        row = db.one(
            c,
            "select id,email_confirmed_at from auth.users where lower(email)=:email",
            email=email,
        )
        if not row and create:
            password = (
                settings().bootstrap_admin_password.get_secret_value()
                or getpass.getpass("New administrator password: ")
            )
            if len(password) < 12:
                raise ValueError("Use a password of at least 12 characters")
            # Do not mark the email verified on behalf of the recipient.
            supa(
                "/auth/v1/signup",
                "POST",
                admin=False,
                json={
                    "email": email,
                    "password": password,
                    "data": {
                        "application": "concordat",
                        "full_name": "Administrator",
                        "employee_id": "Bootstrap",
                        "department": "Operations",
                        "requested_role": "administrator",
                    },
                },
            )
            return (
                "Registration submitted. Verify the email, then rerun without --create."
            )
        if not row or not row["email_confirmed_at"]:
            return "Awaiting verified registration"
        user = db.one(
            c,
            "update concordat.profiles set role='administrator',status='APPROVED' where id=:id returning *",
            id=row["id"],
        )
        if not user:
            raise ValueError("Register using Concordat first")
        db.event(c, user, "administrator.bootstrapped", user["id"])
    return "Verified administrator activated"


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--email")
    p.add_argument("--create", action="store_true")
    args = p.parse_args()
    print(
        bootstrap(
            args.email
            or settings().bootstrap_admin_email
            or input("Administrator email: "),
            args.create,
        )
    )
