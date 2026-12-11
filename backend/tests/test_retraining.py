from copy import deepcopy
from backend.app.oms import simulated
from backend.app.retraining import fit
from backend.app.policy import default


def test_test_labels_cannot_change_active_weights():
    history = []
    for i in range(10):
        terms = simulated(100+i)
        history.append(dict(id=str(i),approved=terms.copy(),original=terms.copy(),internal=terms))
    candidates = [dict(id=r["id"],terms=r["internal"]) for r in history]
    for r in history:
        r["candidates"] = candidates
    rules = default()["policy"]
    weights, report = fit(history,rules)
    assert weights["version"].startswith("desk-")
    assert report["training_trades"] + report["validation_trades"] + report["held_out_trades"] == 10
    changed = deepcopy(history)
    for r in changed[-report["held_out_trades"]:]:
        r["candidates"] = []
        r["original"] = {}
    same, different = fit(changed,rules)
    assert same == weights
    assert different["active_correct"] == different["fields_agreeing"] == 0
    assert report["active_correct"] == report["held_out_trades"]
