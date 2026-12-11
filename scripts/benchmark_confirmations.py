"""Measure the active desk model on unseen synthetic confirmations with source labels."""
import csv
import io
import json
from backend.app.extract import extract
from backend.app.finance import normalize
from backend.app.linkage import rank, identify
from backend.app.oms import simulated


def benchmark(weights, policy):
    candidates = [{"id": str(i), "terms": normalize(simulated(i))} for i in range(21001,21101)]
    fields = exact = correct = wrong = 0
    for i, row in enumerate(candidates):
        source = dict(row["terms"], reference=f"EXT-BENCH-{i:04}")
        if i % 3 == 0:
            name, data = "confirmation.json", json.dumps(source).encode()
        elif i % 3 == 1:
            buf = io.StringIO()
            writer = csv.DictWriter(buf,fieldnames=list(source))
            writer.writeheader()
            writer.writerow(source)
            name, data = "confirmation.csv", buf.getvalue().encode()
        else:
            name, data = "confirmation.txt", "\n".join(f"{k}: {v}" for k,v in source.items()).encode()
        extracted, _, _ = extract(name,data)
        fields += len(source)
        exact += sum(extracted.get(k) == v for k,v in source.items())
        choices = rank(extracted,candidates,weights)
        if identify(choices,policy["min_score"],policy["min_margin"]) == "IDENTIFIED":
            if choices[0]["id"] == row["id"]:
                correct += 1
            else:
                wrong += 1
    return dict(trades=len(candidates),fields=fields,exact_fields=exact,correct=correct,wrong=wrong,
                abstained=len(candidates)-correct-wrong)
