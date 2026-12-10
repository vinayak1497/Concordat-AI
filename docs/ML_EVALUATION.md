# Model evaluation

Run `python -m ml.train` from the repository root. Seed 731 generates 10,000 underlying identities. Splits assign 7,000 identities to training, 1,500 to validation and 1,500 to test before forming one positive, a random negative and a harder near-neighbour per identity. The test set has 4,500 pairs. References, aliases, missing dates and amounts vary.

| Model | Precision | Recall | F1 |
|---|---:|---:|---:|
| Weighted baseline | 1.0000 | 0.8367 | 0.9111 |
| Logistic regression | 0.9993 | 0.9987 | 0.9990 |
| Histogram gradient boosting | 0.9993 | 1.0000 | 0.9997 |

Both trained models ranked the true positive first in 99.93% of the three-candidate test groups. Logistic regression was selected for portable coefficient-only inference. Its pairwise false-positive rate was 0.0333%. The validation comparison selected 0.80. The configured live gate is stricter at 0.95 with a 0.10 margin. The table measures the validation-selected threshold. Live retrieval recall across a full populated order book and precision at the operational gate require separate evaluation.

The data generator is narrow. No bank dataset, independent market shift or trader time study was used. The raw timing measurements and coefficients are in `ml/evaluation.json` and `backend/app/model.json`.

Run `python -m ml.evaluate_aliases` to reproduce the separate counterparty mapping experiment. Seven reviewed example mappings improved exact canonicalization from 0/14 to 14/14 on later synthetic documents using the same aliases. This measures reuse of known aliases. In the live workflow a manager explicitly approves the mapping when checking revised terms.

