"""Fit a desk-specific logistic ranker on independently reviewed confirmations."""
import hashlib
import json
import math
from . import db
from .finance import required
from .linkage import features, model, rank, identify


def fit(history, policy):
    # One example per execution. The final chronological block stays out of fitting.
    baseline = model()
    if len(history) < 5:
        return baseline, {"approved_trades": len(history), "status": "Awaiting five distinct approved trades"}
    split = len(history) - max(1, math.ceil(len(history) / 5))
    train, validation, test = history[:split-1], history[split-1:split], history[split:]
    train_candidates = [{"id": r["id"], "terms": r["internal"]} for r in train]
    pairs = []
    for r in train:
        negatives = [x for x in rank(r["original"], train_candidates) if x["id"] != r["id"]][:3]
        ids = {r["id"], *(x["id"] for x in negatives)}
        pairs.extend((features(r["original"], x["terms"]), int(x["id"] == r["id"])) for x in train_candidates if x["id"] in ids)
    weights = baseline["coefficients"].copy()
    bias = baseline["intercept"]
    for _ in range(24):
        for row, label in pairs:
            score = bias + sum(w*x for w,x in zip(weights,row))
            error = label - 1 / (1 + math.exp(-max(-60,min(60,score))))
            bias += .03 * error
            weights = [w + .03 * error * x for w,x in zip(weights,row)]
    version = hashlib.sha256(json.dumps([weights,bias]).encode()).hexdigest()[:12]
    trained = dict(baseline, coefficients=weights, intercept=bias, version="desk-"+version)
    def evaluate(weights, examples):
        correct = wrong = 0
        for r in examples:
            ranked = rank(r["original"], r["candidates"], weights)
            if identify(ranked, policy["min_score"], policy["min_margin"]) == "IDENTIFIED":
                if ranked[0]["id"] == r["id"]:
                    correct += 1
                else:
                    wrong += 1
        return correct, wrong
    old, new = evaluate(baseline, validation), evaluate(trained, validation)
    selected = trained if new[0] >= old[0] and new[1] <= old[1] else baseline
    before, after = evaluate(baseline,test), evaluate(trained,test)
    deployed = evaluate(selected,test)
    fields = [(r["original"].get(k),r["approved"][k]) for r in test for k in required(r["approved"]) if k in r["approved"]]
    return selected, dict(approved_trades=len(history), training_trades=len(train), validation_trades=len(validation), active_correct=deployed[0], active_wrong=deployed[1], held_out_trades=len(test),
        matching_correct=after[0], matching_wrong=after[1], baseline_correct=before[0], baseline_wrong=before[1],
        evaluated_model=trained["version"], reviewed_fields=len(fields), fields_agreeing=sum(x==y for x,y in fields),
        status="Evaluated")


def refresh(c, org, policy):
    db.one(c,"select pg_advisory_xact_lock(hashtext(:org))",org=str(org))
    history = db.rows(c,"""select * from (
        select distinct on (a.trade_id) a.trade_id::text as id, a.created_at, d.original,
        a.terms as approved,t.terms as internal
        from concordat.approvals a join concordat.cases cs on cs.id=a.case_id
        join concordat.documents d on d.id=cs.document_id join concordat.trades t on t.id=a.trade_id
        where cs.org=:org and cs.state='RESOLVED' and cs.outcome='MATCHED' and a.decision='APPROVED'
        and a.checker<>a.maker and a.trade_id=cs.trade_id and a.revision=cs.revision-1
        order by a.trade_id,a.created_at desc,a.id
        ) grouped order by created_at desc,id limit 120""",org=org)
    history.reverse()
    from .workflow import candidates_for
    for r in history[-(1+math.ceil(len(history)/5)):]:
        r["candidates"] = candidates_for(c,org,r["original"])
    weights, report = fit(history,policy)
    db.one(c,"""insert into concordat.desk_models(org,weights,report) values(:org,cast(:w as jsonb),cast(:r as jsonb))
        on conflict(org) do update set weights=excluded.weights,report=excluded.report,updated_at=now() returning org""",
        org=org,w=json.dumps(weights),r=json.dumps(report))
    return report
