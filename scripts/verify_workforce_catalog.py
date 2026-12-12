"""Local catalog and rollback-only IAM checks after running verify_workforce."""

from uuid import uuid4

from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from backend.app import db
from scripts.bootstrap import local_only


def verify():
    local_only()
    with db.engine().connect() as c:
        # All statements below are rolled back when this connection closes.
        org = db.one(
            c,
            """select p.org from concordat.profiles p join concordat.organizations o on o.id=p.org
                    where o.code like 'QA%' and exists(select 1 from concordat.cases where org=p.org) and p.role='administrator' and p.status='APPROVED'
                    group by p.org having count(*)>=2 limit 1""",
        )
        if not org:
            raise SystemExit("Run scripts.verify_workforce first")
        tenant = org["org"]
        admins = db.rows(
            c,
            """select p.id,p.employee_directory_id from concordat.profiles p
                      where p.org=:org and p.role='administrator' and status='APPROVED' order by p.id""",
            org=tenant,
        )
        assert len(admins) >= 2
        employee = db.one(
            c,
            """select id,version from concordat.employee_directory
                        where org=:org and employee_id='NB006'""",
            org=tenant,
        )
        target = employee["id"]

        def deny(statement, expected, **params):
            try:
                with c.begin_nested():
                    c.execute(text(statement), params)
            except DBAPIError as exc:
                if exc.orig.sqlstate != expected:
                    raise
            else:
                raise AssertionError("Expected database rejection")

        deny(
            """insert into concordat.employee_directory(org,employee_id,corporate_email,full_name,department,designation,joining_date,employment_status,eligible_roles)
             select org,employee_id,:mail,full_name,department,designation,joining_date,employment_status,eligible_roles
             from concordat.employee_directory where id=:id""",
            "23505",
            id=target,
            mail=uuid4().hex + "@fixture.example",
        )
        deny(
            """insert into concordat.employee_directory(org,employee_id,corporate_email,full_name,department,designation,joining_date,employment_status,eligible_roles)
             select org,:number,corporate_email,full_name,department,designation,joining_date,employment_status,eligible_roles
             from concordat.employee_directory where id=:id""",
            "23505",
            id=target,
            number=uuid4().hex.upper(),
        )
        deny(
            "update concordat.profiles set employee_directory_id=:other where id=:uid",
            "23505",
            uid=admins[0]["id"],
            other=admins[1]["employee_directory_id"],
        )
        deny(
            "update concordat.bootstrap_seats set seat=seat where org=:org",
            "P0001",
            org=tenant,
        )
        deny(
            "delete from concordat.security_events where org=:org", "P0001", org=tenant
        )
        request = db.one(
            c,
            """insert into concordat.access_requests(org,employee,action,requested_role,reason,employee_version,profile_version,maker,expires_at)
            values(:org,:employee,'provision','analyst','Expired fixture',:version,0,:maker,now()-interval '1 minute') returning id""",
            org=tenant,
            employee=target,
            version=employee["version"],
            maker=admins[0]["id"],
        )
        deny(
            "update concordat.access_requests set reason='Edited fixture' where id=:rid",
            "P0001",
            rid=request["id"],
        )
        from backend.app.iam import expire

        expire(c, tenant)
        assert (
            db.one(
                c,
                "select decision from concordat.access_requests where id=:rid",
                rid=request["id"],
            )["decision"]
            == "expired"
        )
        assert not db.one(
            c,
            "select id from concordat.provisioning_jobs where request=:rid",
            rid=request["id"],
        )
        assert not db.rows(
            c,
            """select relname from pg_class t join pg_namespace n on n.oid=t.relnamespace
             where n.nspname='concordat' and t.relkind='r' and not t.relrowsecurity""",
        )
        assert not db.rows(
            c,
            "select tablename from pg_publication_tables where schemaname='concordat'",
        )
        assert not db.rows(c, "select id from storage.buckets where public")
        assert not db.rows(
            c,
            """select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
            where n.nspname='concordat' and prosecdef and not exists(
                select 1 from unnest(proconfig) value where value like 'search_path=%')""",
        )
        assert not db.rows(
            c,
            """select id from concordat.security_events
            where org=:org and actor is not null and actor_role is null and correlation_id is not null""",
            org=tenant,
        )
        foreign = db.one(
            c,
            """select p.org,p.id from concordat.profiles p join concordat.organizations o on o.id=p.org
                         where p.org<>:org and o.code like 'QA%' limit 1""",
            org=tenant,
        )
        assert foreign
        other = foreign["org"]
        link = db.one(
            c,
            """select a.id,a.case_id,t.document_id from concordat.approvals a
             join concordat.cases t on t.id=a.case_id where a.org=:org limit 1""",
            org=tenant,
        )
        assert link
        deny(
            "update concordat.documents set path=:path where id=:id",
            "23514",
            path=str(other) + "/" + "b" * 64 + ".pdf",
            id=link["document_id"],
        )
        print("PASS valid-looking document path with another tenant prefix rejected")
        doc = db.one(
            c,
            """insert into concordat.documents(org,owner_id,name,sha,path)
            values(:org,:uid,'fixture.txt',:digest,:path) returning id""",
            org=other,
            uid=foreign["id"],
            digest="a" * 64,
            path=str(other) + "/" + "a" * 64 + ".txt",
        )
        deny(
            "insert into concordat.document_links(parent_id,child_id) values(:parent,:child)",
            "23503",
            parent=link["document_id"],
            child=doc["id"],
        )
        deny(
            "insert into concordat.outbox(org,case_id,body) values(:org,:case_id,'Fixture')",
            "23503",
            org=other,
            case_id=link["case_id"],
        )
        deny(
            "insert into concordat.aliases(org,alias,canonical,approval) values(:org,'Alias fixture','Fixture',:approval)",
            "23503",
            org=other,
            approval=link["id"],
        )
        deny(
            "insert into concordat.events(org,actor,role,event) values(:org,:actor,'analyst','test')",
            "23503",
            org=tenant,
            actor=foreign["id"],
        )
        # Simulate a provider-confirmed email change inside the same rollback-only transaction.
        c.execute(
            text("update auth.users set email=:email where id=:id"),
            {"email": uuid4().hex + "@fixture.example", "id": admins[0]["id"]},
        )
        assert (
            db.one(
                c,
                "select status from concordat.profiles where id=:id",
                id=admins[0]["id"],
            )["status"]
            == "QUARANTINED"
        )
        assert not db.one(
            c, "select id from concordat.viable_admins where id=:id", id=admins[0]["id"]
        )
        print(
            "PASS tenant-safe attachments, outbox, aliases, historical actors and Auth email change quarantine"
        )
        print(
            "PASS duplicate identity, immutable bootstrap, audit deletion, request edit, expiry, RLS, publication, private buckets and function configuration"
        )


if __name__ == "__main__":
    verify()
