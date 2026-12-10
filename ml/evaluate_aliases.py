"""Evaluate a reviewed alias vocabulary on separate confirmation documents."""
import json
from pathlib import Path
from backend.app.extract import extract
from backend.app.oms import simulated
def run():
    sources=[simulated(i) for i in range(1,22)]
    approved={t["counterparty"]+" OPERATIONS":t["counterparty"] for t in sources[:7]}
    scores=[]
    for aliases in ({},approved):
        correct=0
        for t in sources[7:]:
            external=dict(t,counterparty=t["counterparty"]+" OPERATIONS")
            fields,_,_=extract("held-out.json",json.dumps(external).encode(),aliases)
            correct+=fields["counterparty"]==t["counterparty"]
        scores.append(correct)
    report=dict(approved_mappings=len(approved),held_out_documents=len(sources[7:]),before_correct=scores[0],after_correct=scores[1],metric="Exact counterparty canonicalization on known reviewed aliases")
    Path("ml/learning-evaluation.json").write_text(json.dumps(report,indent=2))
    print(json.dumps(report))
if __name__=="__main__": run()

