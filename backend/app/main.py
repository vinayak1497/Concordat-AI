import io, json, logging, threading
from contextlib import asynccontextmanager
from . import retraining
from pathlib import Path
from typing import Literal
from uuid import UUID
from fastapi import FastAPI, Depends, HTTPException, UploadFile, Query
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.exc import SQLAlchemyError
from . import db, services, workflow
from .extract import validate_file, extract, tabular
from .finance import normalize, validate_terms, SCHEMAS, compare
from .preview import preview
from .oms import snapshot
from .security import profile, analyst, manager, admin, desk, approved
from .settings import settings
from .limits import RequestLimits
from .reports import register
from . import automation
from . import admin_views, intake
from . import policy
from starlette.concurrency import run_in_threadpool

wake_worker = threading.Event()


def process_backlog(stop):
    while not stop.is_set():
        try:
            with db.engine().connect() as c:
                desks = db.rows(c, """select distinct on (org) org,owner_id as id from concordat.documents
                    where state='QUEUED' order by org,created_at""")
            progress = False
            for desk_user in desks:
                if stop.is_set():
                    return
                result = drain(dict(desk_user, id=None, role="automation"))
                progress |= result["state"] == "PROCESSED"
            if progress:
                continue
        except Exception:
            logging.getLogger(__name__).exception("Queue worker could not complete sweep")
        wake_worker.wait(20)
        wake_worker.clear()


@asynccontextmanager
async def lifespan(app):
    stop = threading.Event()
    worker = threading.Thread(target=process_backlog,args=(stop,),daemon=True)
    worker.start()
    try:
        yield
    finally:
        stop.set()
        wake_worker.set()


app = FastAPI(lifespan=lifespan,title="Concordat AI", version="1.0")
app.add_middleware(GZipMiddleware, minimum_size=1500, compresslevel=2)
app.add_middleware(RequestLimits, max_bytes=settings().max_upload_mb * 1024**2 + 65536)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings().cors_allowed_origins,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
)
P = "/api/v1"
register(app, P)
automation.register(app, P)
admin_views.register(app, P)
policy.register(app,P)


@app.exception_handler(ValueError)
def invalid(request, exc):
    return JSONResponse({"detail": str(exc)[:240]}, 422)


@app.exception_handler(SQLAlchemyError)
def database_error(request, exc):
    return JSONResponse(
        {"detail": "Database operation unavailable. Retry or inspect service health."},
        503,
    )


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/ready")
def ready():
    with db.engine().begin() as c:
        db.rows(c, "select id from concordat.organizations limit 1")
    return {"status": "ready"}


@app.get(P + "/me")
def me(with_overview: bool = False, user=Depends(profile)):
    if with_overview and user["status"] == "APPROVED" and user["role"] in ("analyst", "operations_manager", "administrator"):
        return {**user, "overview": overview(user)}
    return user


class UserDecision(BaseModel):
    status: Literal["APPROVED", "REJECTED", "SUSPENDED"]
    role: Literal["analyst", "operations_manager", "administrator"]
    reason: str = Field(min_length=3, max_length=500)


@app.get(P + "/users")
def users(user=Depends(admin)):
    with db.engine().begin() as c:
        return db.rows(
            c,
            "select * from concordat.profiles where org=:org order by created_at desc",
            org=user["org"],
        )


@app.patch(P + "/users/{id}")
def manage(id: UUID, body: UserDecision, user=Depends(admin)):
    if id == user["id"]:
        raise HTTPException(409, "Another administrator must review your account")
    with db.engine().begin() as c:
        row = db.one(
            c,
            "update concordat.profiles set status=:status,role=:role where id=:id and org=:org returning *",
            id=id,
            org=user["org"],
            status=body.status,
            role=body.role,
        )
        if not row:
            raise HTTPException(404, "Account unavailable")
        db.event(c, user, "account.reviewed", id, **body.model_dump())
        return row


def add_trade(c, user, values, source):
    t = normalize(values)
    issues = validate_terms(t)
    if issues or not t.get("reference"):
        raise ValueError(", ".join(issues) or "Missing reference")
    kw = {k: t[k] for k in ("reference", "instrument", "counterparty", "trade_date")}
    r = db.one(
        c,
        """insert into concordat.trades(org,reference,instrument,counterparty,trade_date,terms,source)
        values(:org,:reference,:instrument,:counterparty,:trade_date,cast(:terms as jsonb),:source) on conflict(org,reference,version) do nothing returning id""",
        org=user["org"],
        terms=json.dumps(t),
        source=source,
        **kw,
    )
    if not r:
        old = db.one(
            c,
            "select terms from concordat.trades where org=:org and reference=:ref and version=1",
            org=user["org"],
            ref=t["reference"],
        )
        if old["terms"] != t:
            raise ValueError("Existing executed reference has different terms")
    return int(bool(r))


@app.get(P + "/oms")
def oms(
    offset: int = Query(0, ge=0, le=10000),
    limit: int = Query(25, ge=1, le=100),
    user=Depends(desk),
):
    return snapshot(offset, limit, user["org"])[1]


@app.post(P + "/trades/sync")
def sync(
    count: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0, le=10000),
    user=Depends(analyst),
):
    source,records=snapshot(offset,count,user["org"])
    with db.engine().begin() as c:
        added = sum(
            add_trade(c, user, terms, source) for terms in records
        )
        db.event(c, user, "oms.synchronized", added=added)
    return {"added": added}


@app.post(P + "/trades")
def manual(terms: dict[str, str], user=Depends(analyst)):
    with db.engine().begin() as c:
        added = add_trade(c, user, terms, "Manual entry")
        db.event(c, user, "trade.entered", reference=terms.get("reference"))
    return {"added": added}


async def read_upload(file):
    data = await file.read(settings().max_upload_mb * 1024**2 + 1)
    name = Path(file.filename or "").name[:180]
    ext = validate_file(name, data)
    return name, ext, data


@app.post(P + "/trades/import")
async def import_trades(file: UploadFile, user=Depends(analyst)):
    name, ext, data = await read_upload(file)
    if ext not in (".xlsx", ".csv"):
        raise ValueError("Choose an Excel or CSV file")
    with db.engine().begin() as c:
        added = 0
        for n, t in enumerate(tabular(ext, data), 2):
            try:
                added += add_trade(c, user, t, "Imported " + name)
            except ValueError as exc:
                raise ValueError(f"Row {n}: {exc}") from exc
        db.event(c, user, "trades.imported", added=added)
    return {"added": added}


@app.get(P + "/trades")
def trades(
    q: str = Query("", max_length=100),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    user=Depends(desk),
):
    with db.engine().begin() as c:
        return db.rows(
            c,
            """select t.*,case when r.trade_id is not null then 'CONFIRMED' when exists(select 1 from concordat.cases a where a.trade_id=t.id) then 'RECEIVED' else 'MISSING_CONFIRMATION' end as confirmation_status from concordat.trades t left join concordat.oms_receipts r on t.id=r.trade_id where org=:org and (reference ilike :q or counterparty ilike :q or instrument ilike :q) order by reference limit :limit offset :offset""",
            org=user["org"],
            q="%" + q + "%",
            limit=limit,
            offset=offset,
        )


def queue(user):
    return "concordat_" + str(user["org"]).replace("-", "")


@app.post(P + "/documents")
async def upload(file: UploadFile, user=Depends(analyst)):
    name, ext, data = await read_upload(file)
    result = await run_in_threadpool(intake.ingest, user, name, data, queue(user))
    wake_worker.set()
    return result


@app.get(P + "/documents")
def documents(user=Depends(desk)):
    with db.engine().begin() as c:
        return db.rows(
            c,
            "select id,name,state,provider,error,attempts,created_at from concordat.documents where org=:org and (owner_id=:uid or :manager) order by created_at desc limit 200",
            org=user["org"],
            uid=user["id"],
            manager=user["role"] == "operations_manager",
        )


@app.post(P + "/queue/drain")
def drain(user=Depends(analyst)):
    # Keep dequeue and case commit together. Transaction rollback immediately restores visibility.
    with db.engine().begin() as c:
        if not db.one(c, "select pg_try_advisory_xact_lock(77291001) as ok")["ok"]:
            return {"state": "BUSY"}
        msg = db.one(
            c,
            "select * from pgmq.read(:q,:vt,1)",
            q=queue(user),
            vt=settings().queue_visibility_timeout_seconds,
        )
        if not msg:
            return {"state": "EMPTY"}
        doc = db.one(
            c,
            "select * from concordat.documents where id=:id and org=:org for update",
            id=msg["message"]["id"],
            org=user["org"],
        )
        if doc and doc["state"] == "QUEUED":
            aliases = {
                r["alias"]: r["canonical"]
                for r in db.rows(
                    c,
                    "select * from concordat.aliases where org=:org and active",
                    org=user["org"],
                )
            }
            db.one(
                c,
                "update concordat.documents set attempts=attempts+1 where id=:id returning id",
                id=doc["id"],
            )
            try:
                data = services.read(settings().storage_external_bucket, doc["path"])
                terms, evidence, provider = extract(doc["name"], data, aliases)
            except ValueError as exc:
                workflow.record_case(c, user, doc, {}, {}, "Review", str(exc)[:220])
            except Exception:
                if doc["attempts"] + 1 < settings().queue_max_attempts:
                    return {"state": "RETRY", "attempt": doc["attempts"] + 1}
                workflow.record_case(
                    c,
                    user,
                    doc,
                    {},
                    {},
                    "Review",
                    "Processing failed after bounded retries. Inspect the source or submit a clearer revision.",
                )
            else:
                workflow.record_case(c, user, doc, terms, evidence, provider)
        db.one(c, "select pgmq.archive(:q,:id)", q=queue(user), id=msg["msg_id"])
    return {"state": "PROCESSED"}


def scope(c, user, id, lock=False):
    row = db.one(
        c,
        "select * from concordat.cases where org=:org and id=:id and (assignee=:uid or :mgr)"
        + (" for update" if lock else ""),
        org=user["org"],
        id=id,
        uid=user["id"],
        mgr=user["role"] == "operations_manager",
    )
    if not row:
        raise HTTPException(404, "Case unavailable")
    return row


@app.get(P + "/cases")
def cases(summary: bool = False, user=Depends(desk)):
    columns = ("a.id,a.state,a.outcome,a.updated_at,a.terms->>'reference' as reference,"
               "a.result->'risk'->>'priority' as priority") if summary else "a.*"
    with db.engine().begin() as c:
        return db.rows(
            c,
            f"select {columns},d.name from concordat.cases a join concordat.documents d on a.document_id=d.id where a.org=:org and (a.assignee=:uid or :mgr) order by (a.state='RESOLVED'),(a.result->'risk'->>'score')::int desc,a.created_at desc limit 200",
            org=user["org"],
            uid=user["id"],
            mgr=user["role"] == "operations_manager",
        )


@app.get(P + "/cases/{id}")
def detail(id: UUID, compact: bool = False, user=Depends(desk)):
    with db.engine().connect() as c:
        case = db.one(c, """select a.*,d.path as source_path,
          jsonb_build_object('name',d.name,'original',d.original,'evidence',d.evidence,'provider',d.provider) as document,
          coalesce((select jsonb_agg(jsonb_build_object('event',e.event,'created_at',e.created_at,'role',e.role,
            'detail',case when :compact then jsonb_build_object('note',e.detail->'note','reason',e.detail->'reason') else e.detail end)
            order by e.id desc) from concordat.events e where e.org=a.org and e.entity=a.id),'[]') as history,
          coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from concordat.approvals p
            where p.case_id=a.id),'[]') as approvals
          from concordat.cases a join concordat.documents d on a.document_id=d.id
          where a.id=:id and a.org=:org and (a.assignee=:uid or :mgr)""",
          id=id,org=user["org"],uid=user["id"],mgr=user["role"]=="operations_manager",compact=compact)
    if not case:
        raise HTTPException(404,"Case unavailable")
    path = case.pop("source_path")
    if not compact:
        case["document"]["url"] = services.signed(settings().storage_external_bucket,path)
    case["automated_outreach"] = automation.enabled()
    return case


@app.get(P + "/cases/{id}/source")
def source(id: UUID,user=Depends(desk)):
    with db.engine().connect() as c:
        doc = db.one(c,"""select d.path from concordat.cases a join concordat.documents d on d.id=a.document_id
            where a.id=:id and a.org=:org and (a.assignee=:uid or :mgr)""",
            id=id,org=user["org"],uid=user["id"],mgr=user["role"]=="operations_manager")
    if not doc:
        raise HTTPException(404,"Case unavailable")
    return {"url":services.signed(settings().storage_external_bucket,doc["path"])}


@app.get(P + "/cases/{id}/preview")
def case_preview(id: UUID,user=Depends(desk)):
    with db.engine().connect() as c:
        doc = db.one(c,"""select d.id,d.path,d.name from concordat.cases a join concordat.documents d on d.id=a.document_id
            where a.id=:id and a.org=:org and (a.assignee=:uid or :mgr)""",
            id=id,org=user["org"],uid=user["id"],mgr=user["role"]=="operations_manager")
        parent = db.one(c,"""select p.path,p.name from concordat.document_links l
            join concordat.documents p on p.id=l.parent_id
            where l.child_id=:id and p.org=:org order by p.created_at desc limit 1""",
            id=doc["id"],org=user["org"]) if doc else None
    if not doc:
        raise HTTPException(404,"Case unavailable")
    extension = Path(doc["name"]).suffix.lower()
    data = b"" if extension in (".pdf",".png",".jpg",".jpeg") else services.read(
        settings().storage_external_bucket,doc["path"]
    )
    try:
        result = preview(doc["name"],data)
    except Exception:
        result = {"name":doc["name"],"kind":"binary","note":"Preview unavailable. Open the original file."}
    result["url"] = services.signed(settings().storage_external_bucket,doc["path"])
    if parent and Path(parent["name"]).suffix.lower() in (".eml",".msg"):
        try:
            context = preview(parent["name"],services.read(settings().storage_external_bucket,parent["path"]))
            if context.get("kind") == "email":
                result["context"] = context
        except Exception:
            pass
    return result


@app.get(P + "/cases/{id}/compare")
def case_compare(id: UUID,trade_id: UUID,user=Depends(desk)):
    with db.engine().begin() as c:
        case = scope(c,user,id)
        trade = db.one(c,"select id,reference,terms from concordat.trades where org=:org and id=:tid",
            org=user["org"],tid=trade_id)
        if not trade:
            raise ValueError("Unknown internal trade")
        active = policy.active(c,user["org"])
        rows = compare(trade["terms"],case["terms"],active["policy"]["fx_rate_tolerance"],active["version"])
        issues = validate_terms(case["terms"])
        outcome = "EXTRACTION_REVIEW" if issues else "MATCHED" if all(
            row["status"]=="MATCHED" for row in rows
        ) else "UNMATCHED"
        return {
            "trade":{"id":trade["id"],"reference":trade["reference"],"terms":trade["terms"]},
            "rows":rows,
            "issues":issues,
            "outcome":outcome,
            "rule_version":active["version"],
        }


class Proposal(BaseModel):
    terms: dict[str, str]
    trade_id: UUID
    reason: str = Field(min_length=5, max_length=1000)


@app.post(P + "/cases/{id}/propose")
def propose(id: UUID, body: Proposal, user=Depends(analyst)):
    terms = normalize(body.terms)
    if validate_terms(terms):
        raise ValueError("; ".join(validate_terms(terms)))
    with db.engine().begin() as c:
        case = scope(c, user, id, True)
        if case["state"] in ("RESOLVED", "PENDING_APPROVAL"):
            raise HTTPException(409, "This case cannot accept a proposal")
        if not db.one(
            c,
            "select id from concordat.trades where org=:org and id=:tid",
            org=user["org"],
            tid=body.trade_id,
        ):
            raise ValueError("Unknown trade")
        a = db.one(
            c,
            "insert into concordat.approvals(case_id,maker,revision,terms,trade_id,reason) values(:id,:maker,:rev,cast(:terms as jsonb),:tid,:reason) returning id",
            id=id,
            maker=user["id"],
            rev=case["revision"],
            terms=json.dumps(terms),
            tid=body.trade_id,
            reason=body.reason,
        )
        db.one(
            c,
            "update concordat.cases set state='PENDING_APPROVAL',updated_at=now() where id=:id returning id",
            id=id,
        )
        db.event(
            c,
            user,
            "approval.requested",
            id,
            approval=a["id"],
            reason=body.reason,
            previous=case["terms"],
            proposed=terms,
        )
    return {"state": "PENDING_APPROVAL"}


class Decision(BaseModel):
    decision: Literal["APPROVED", "REJECTED", "INVESTIGATE"]
    reason: str = Field(min_length=3, max_length=1000)
    learn_alias: bool = False


@app.post(P + "/cases/{id}/decision")
def decide(id: UUID, body: Decision, user=Depends(manager)):
    with db.engine().begin() as c:
        case = scope(c, user, id, True)
        a = db.one(
            c,
            "select * from concordat.approvals where case_id=:id and decision='PENDING' for update",
            id=id,
        )
        if (
            case["state"] != "PENDING_APPROVAL"
            or not a
            or a["revision"] != case["revision"]
        ):
            raise HTTPException(409, "No current proposal")
        if a["maker"] == user["id"]:
            raise HTTPException(403, "Independent checker required")
        db.one(
            c,
            "update concordat.approvals set checker=:uid,decision=:decision,review_note=:reason where id=:id returning id",
            uid=user["id"],
            decision=body.decision,
            reason=body.reason,
            id=a["id"],
        )
        state = "UNDER_INVESTIGATION"
        if body.decision == "APPROVED":
            outcome, tid, result = workflow.assess(
                c, user["org"], a["terms"], a["trade_id"]
            )
            state = "RESOLVED" if outcome == "MATCHED" else state
            db.one(
                c,
                "update concordat.cases set terms=cast(:terms as jsonb),result=cast(:result as jsonb),outcome=:outcome,trade_id=:tid,revision=revision+1 where id=:id returning id",
                id=id,
                terms=json.dumps(a["terms"]),
                result=json.dumps(result),
                tid=tid,
                outcome=outcome,
            )
            original = case["terms"].get("counterparty")
            canonical = a["terms"].get("counterparty")
            if (
                body.learn_alias
                and state == "RESOLVED"
                and original
                and original != canonical
            ):
                db.one(
                    c,
                    "insert into concordat.aliases(org,alias,canonical,approval) values(:org,:old,:new,:aid) on conflict do nothing returning alias",
                    org=user["org"],
                    old=original,
                    new=canonical,
                    aid=a["id"],
                )
            db.event(c, user, "trade.rematched", id, result=result, outcome=outcome)
        db.one(
            c,
            "update concordat.cases set state=:s,updated_at=now() where id=:id returning id",
            s=state,
            id=id,
        )
        if state == "RESOLVED":
            retraining.refresh(c,user["org"],policy.active(c,user["org"])["policy"])
        db.event(c, user, "approval.completed", id, **body.model_dump(), state=state)
    return {"state": state}


class Action(BaseModel):
    recorded_externally: bool = False
    action: Literal["OUTREACH", "RESPONSE", "ESCALATE", "ASSIGN", "REOPEN"]
    note: str = Field(min_length=3, max_length=2000)
    assignee: UUID | None = None


@app.post(P + "/cases/{id}/actions")
def act(id: UUID, body: Action, user=Depends(desk)):
    with db.engine().begin() as c:
        case = scope(c, user, id, True)
        if case["state"] == "PENDING_APPROVAL" or (case["state"] == "RESOLVED") != (
            body.action == "REOPEN"
        ):
            raise HTTPException(409, "Action unavailable in this state")
        if (
            body.action in ("ASSIGN", "ESCALATE", "REOPEN")
            and user["role"] != "operations_manager"
        ):
            raise HTTPException(403, "Manager required")
        if body.action == "RESPONSE" and case["state"] != "AWAITING_COUNTERPARTY":
            raise HTTPException(409, "No outstanding clarification request")
        owner = case["assignee"]
        if body.action == "ASSIGN":
            account = db.one(
                c,
                "select id from concordat.profiles where org=:org and id=:uid and status='APPROVED' and role='analyst'",
                org=user["org"],
                uid=body.assignee,
            )
            if not account:
                raise ValueError("Choose an approved desk analyst")
            owner = account["id"]
        state = {
            "OUTREACH": "AWAITING_COUNTERPARTY",
            "RESPONSE": "UNDER_INVESTIGATION",
            "ASSIGN": "ASSIGNED",
            "ESCALATE": "ESCALATED",
            "REOPEN": "UNDER_INVESTIGATION",
        }[body.action]
        db.one(
            c,
            "update concordat.cases set state=:s,assignee=:owner,updated_at=now() where id=:id returning id",
            s=state,
            owner=owner,
            id=id,
        )
        delivery = "simulated" if body.action in ("OUTREACH", "RESPONSE") else None
        if body.recorded_externally and body.action in ("OUTREACH", "RESPONSE"):
            delivery = "recorded_external"
        elif body.action == "OUTREACH" and automation.enabled():
            db.one(
                c,
                "insert into concordat.outbox(org,case_id,body) values(:org,:id,:body) returning id",
                org=user["org"],
                id=id,
                body=body.note,
            )
            delivery = "queued"
        db.event(c, user, body.action.lower(), id, note=body.note, delivery=delivery)
    return {"state": state}


@app.post(P + "/cases/{id}/confirmation")
def confirmation(id: UUID, user=Depends(desk)):
    from reportlab.pdfgen.canvas import Canvas

    with db.engine().begin() as c:
        case = scope(c, user, id, True)
        if case["state"] != "RESOLVED" or case["outcome"] != "MATCHED":
            raise HTTPException(409, "All mandatory terms must match")
        dest = f"{user['org']}/{id}-{case['revision']}.pdf"
        b = io.BytesIO()
        pdf = Canvas(b)
        pdf.setFont("Helvetica-Bold", 18)
        pdf.drawString(50, 785, "Concordat AI | Trade confirmation")
        pdf.setFont("Helvetica", 10)
        pdf.drawString(
            50, 756, "Simulated confirmation record. Financial terms verified."
        )
        for i, (k, v) in enumerate(sorted(case["terms"].items())):
            pdf.drawString(50, 720 - i * 19, f"{k.replace('_', ' ').title()}: {v}")
        pdf.save()
        services.save(
            settings().storage_generated_bucket, dest, b.getvalue(), "application/pdf"
        )
        inserted = db.one(
            c,
            "insert into concordat.oms_receipts(trade_id,case_id) values(:t,:id) on conflict do nothing returning trade_id",
            t=case["trade_id"],
            id=id,
        )
        if inserted:
            db.event(
                c, user, "trade.confirmation.generated", id, revision=case["revision"]
            )
        return {"url": services.signed(settings().storage_generated_bucket, dest)}


@app.get(P + "/audit")
def audit(user=Depends(approved)):
    with db.engine().begin() as c:
        return db.rows(
            c,
            "select id,event,role,entity,created_at from concordat.events where org=:org and (actor=:uid or :all) order by id desc limit 200",
            org=user["org"],
            uid=user["id"],
            all=user["role"] != "analyst",
        )


@app.get(P + "/overview")
def overview(user=Depends(approved)):
    with db.engine().begin() as c:
        if user["role"] == "administrator":
            return db.one(
                c,
                "select count(*) filter(where status='PENDING') as pending,count(*) filter(where status='APPROVED') as active,(select count(*) from concordat.documents where org=:org and state='QUEUED') as queued from concordat.profiles where org=:org",
                org=user["org"],
            ) | {"instruments": len(SCHEMAS)}
        return db.one(
            c,
            """select count(*) as received,count(*) filter(where outcome='MATCHED') as matched,count(*) filter(where state<>'RESOLVED') as exceptions,count(*) filter(where state='PENDING_APPROVAL') as approvals,count(*) filter(where state<>'RESOLVED' and terms->>'settlement_date'<current_date::text) as overdue from concordat.cases where org=:org and (assignee=:uid or :mgr)""",
            org=user["org"],
            uid=user["id"],
            mgr=user["role"] == "operations_manager",
        )
