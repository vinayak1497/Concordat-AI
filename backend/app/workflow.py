import json
from typing import TypedDict
from functools import lru_cache
from . import db
from .finance import compare, priority, validate_terms
from .linkage import rank, identify
from .services import explain
from .settings import settings
from . import policy


class State(TypedDict, total=False):
    weights: dict
    rules: dict
    terms: dict
    candidates: list
    forced: str
    ranked: list
    selected: dict
    outcome: str
    rows: list
    issues: list
    risk: dict
    advice: dict


def match(s):
    rules=s.get("rules") or policy.default()
    ranked = rank(s["terms"], s["candidates"], s.get("weights"))
    status = identify(
        ranked, rules["policy"]["min_score"], rules["policy"]["min_margin"]
    )
    selected_id = s.get("forced") or (
        ranked[0]["id"] if status == "IDENTIFIED" else None
    )
    selected = next((r for r in s["candidates"] if str(r["id"]) == selected_id), {})
    rows = compare(selected["terms"], s["terms"],rules["policy"]["fx_rate_tolerance"],rules["version"]) if selected else []
    issues = validate_terms(s["terms"])
    if selected:
        status = (
            "MATCHED"
            if not issues and all(r["status"] == "MATCHED" for r in rows)
            else "UNMATCHED"
        )
    if issues and not selected:
        status = "EXTRACTION_REVIEW"
    return dict(
        ranked=ranked, selected=selected, rows=rows, issues=issues, outcome=status
    )


@lru_cache
def graph():
    from langgraph.graph import StateGraph, START, END

    g = StateGraph(State)
    g.add_node("identify_and_validate", match)
    g.add_node(
        "assess_risk",
        lambda s: {
            "risk": priority(
                s["selected"].get("terms", {}), s["terms"], s["rows"],
                counterparty_risk=s["rules"]["policy"]["counterparty_risks"].get(s["selected"].get("terms",s["terms"]).get("counterparty"),50)
            )
        },
    )
    g.add_node("investigate", lambda s: {"advice": explain(s["rows"], s["outcome"])})
    g.add_edge(START, "identify_and_validate")
    g.add_edge("identify_and_validate", "assess_risk")
    g.add_edge("assess_risk", "investigate")
    g.add_edge("investigate", END)
    return g.compile()


def candidates_for(c,org,terms):
    params = dict(
        org=org,
        ref=terms.get("reference", ""),
        date=terms.get("trade_date"),
        party=terms.get("counterparty", ""),
        instrument=terms.get("instrument", ""),
    )
    return db.rows(
        c,
        """select id,terms from concordat.trades where org=:org and
        (reference=:ref or trade_date=cast(:date as date) or (counterparty=:party and instrument=:instrument))
        order by (reference=:ref) desc,(trade_date=cast(:date as date)) desc nulls last,(counterparty=:party) desc, reference limit 64""",
        **params,
    )


def assess(c, org, terms, forced=None):
    reviewed=None
    if not forced and all(terms.get(k) for k in ("reference","counterparty","instrument","trade_date")):
        hits=db.rows(c,"""select distinct a.trade_id from concordat.approvals a
            join concordat.cases cs on cs.id=a.case_id join concordat.documents d on d.id=cs.document_id
            where cs.org=:org and cs.state='RESOLVED' and cs.outcome='MATCHED'
              and a.decision='APPROVED' and a.trade_id=cs.trade_id and a.checker is not null
              and d.original @> cast(:identity as jsonb) limit 2""",org=org,identity=json.dumps({k:terms[k] for k in ("reference","counterparty","instrument","trade_date")}))
        if len(hits)==1:
            reviewed=hits[0]["trade_id"]
            forced=reviewed
    candidates = candidates_for(c,org,terms)
    if forced:
        row = db.one(
            c,
            "select id,terms from concordat.trades where org=:org and id=:id",
            org=org,
            id=forced,
        )
        if not row:
            raise ValueError("Unknown internal trade")
        if all(r["id"] != row["id"] for r in candidates):
            candidates.append(row)
    stored = db.one(c,"select weights from concordat.desk_models where org=:org",org=org) or {}
    result = graph().invoke(
        dict(**stored, terms=terms, candidates=candidates, forced=str(forced) if forced else "",rules=policy.active(c,org)),
        {"recursion_limit": 8},
    )
    return (
        result["outcome"],
        result["selected"].get("id"),
        {**{k: result[k] for k in ("ranked", "rows", "issues", "risk", "advice","rules")},"model_version":stored.get("weights",{}).get("version","synthetic-lr-1"),"identification_method":"reviewed_reference" if reviewed else "analyst_review" if forced else "model"},
    )


def record_case(c, user, doc, terms, evidence, provider, error=None):
    outcome, trade_id, result = assess(c, user["org"], terms)
    if error:
        outcome = "EXTRACTION_REVIEW"
        result["issues"].insert(0, error)
    state = "RESOLVED" if outcome == "MATCHED" else "ASSIGNED"
    owner=doc["owner_id"]
    if state=="ASSIGNED":
        next_owner=db.one(c,"""select p.id from concordat.profiles p left join concordat.cases a on a.assignee=p.id and a.state<>'RESOLVED'
           where p.org=:org and p.status='APPROVED' and p.role='analyst'
           group by p.id order by count(a.id),(p.id=:owner) desc,p.id limit 1""",org=user["org"],owner=owner)
        if next_owner: owner=next_owner["id"]
    case = db.one(
        c,
        """insert into concordat.cases(org,document_id,trade_id,assignee,outcome,state,terms,result)
        values(:org,:doc,:tid,:owner,:outcome,:state,cast(:terms as jsonb),cast(:result as jsonb)) returning id""",
        org=user["org"],
        doc=doc["id"],
        tid=trade_id,
        owner=owner,
        outcome=outcome,
        state=state,
        terms=json.dumps(terms),
        result=json.dumps(result),
    )
    db.one(
        c,
        "update concordat.documents set state=:state,original=cast(:terms as jsonb),provider=:provider,evidence=cast(:e as jsonb),error=:error where id=:id returning id",
        id=doc["id"],
        state="REVIEW" if error else "PROCESSED",
        terms=json.dumps(terms),
        e=json.dumps(evidence),
        provider=provider,
        error=error,
    )
    db.event(
        c,
        user,
        "trade.matched" if state == "RESOLVED" else "exception.assigned",
        case["id"],
        outcome=outcome,
        provider=provider,
        assignee=owner,
        result=result,
    )
    return case
