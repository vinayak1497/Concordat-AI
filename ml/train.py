"""Run from root: python -m ml.train. Splits source IDs before constructing pairs."""

import json, random, time
from pathlib import Path
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_recall_fscore_support, confusion_matrix
from backend.app.linkage import FEATURES, features
from backend.app.oms import simulated

rng = random.Random(731)
ids = list(range(1, 10001))
rng.shuffle(ids)


def pairs(group):
    X, y = [], []
    for i in group:
        source = simulated(i)
        external = source.copy()
        if rng.random() < 0.85:
            external["reference"] = f"EXT-{i}"
        if rng.random() < 0.16:
            external["counterparty"] += " LTD"
        k = next(
            k
            for k in ("buy_amount", "quantity", "near_buy_amount", "notional")
            if k in source
        )
        if rng.random() < 0.2:
            external[k] = str(int(source[k]) + 250)
        if rng.random() < 0.04:
            external.pop("settlement_date")
        other = simulated(rng.choice(group))
        hard = source.copy()
        hard["reference"] = other["reference"]
        hard[k] = str(int(source[k]) // 2)
        hard["settlement_date"] = other["settlement_date"]
        for candidate, label in ((source, 1), (other, 0), (hard, 0)):
            X.append(features(external, candidate))
            y.append(label)
    return np.array(X), np.array(y)


def metrics(y, scores, t):
    pred = scores >= t
    p, r, f, _ = precision_recall_fscore_support(
        y, pred, average="binary", zero_division=0
    )
    tn, fp, fn, tp = confusion_matrix(y, pred).ravel()
    return dict(
        precision=p,
        recall=r,
        f1=f,
        false_positive_rate=fp / (fp + tn),
        threshold=float(t),
    )


def run():
    train, y = pairs(ids[:7000])
    val, v = pairs(ids[7000:8500])
    test, t = pairs(ids[8500:])
    models = {
        "logistic": LogisticRegression(C=20, max_iter=400),
        "gradient_boosting": HistGradientBoostingClassifier(
            max_iter=45, random_state=731
        ),
    }
    report = {}
    for name, model in models.items():
        model.fit(train, y)
        vs = model.predict_proba(val)[:, 1]
        choices = [metrics(v, vs, cut) for cut in np.arange(0.80, 0.995, 0.005)]
        threshold = max(choices, key=lambda m: (m["precision"] >= 0.99, m["f1"]))[
            "threshold"
        ]
        start = time.perf_counter()
        scores = model.predict_proba(test)[:, 1]
        entry = metrics(t, scores, threshold)
        entry.update(
            batch_ms_per_pair=(time.perf_counter() - start) * 1000 / len(test),
            rank_one=float(
                np.mean(
                    scores.reshape(-1, 3)[:, 0]
                    > scores.reshape(-1, 3)[:, 1:].max(axis=1)
                )
            ),
        )
        report[name] = entry
    report["weighted_baseline"] = metrics(
        t, test @ np.array([0.1, 0.12, 0.16, 0.1, 0.13, 0.13, 0.16, 0.10]), 0.89
    )
    m = models["logistic"]
    Path("backend/app/model.json").write_text(
        json.dumps(
            dict(
                version="synthetic-lr-1",
                features=FEATURES,
                intercept=float(m.intercept_[0]),
                coefficients=m.coef_[0].tolist(),
                threshold=report["logistic"]["threshold"],
            ),
            indent=2,
        )
    )
    Path("ml/evaluation.json").write_text(
        json.dumps(
            dict(
                seed=731,
                train_ids=7000,
                validation_ids=1500,
                test_ids=1500,
                metrics=report,
            ),
            indent=2,
        )
    )
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    run()
