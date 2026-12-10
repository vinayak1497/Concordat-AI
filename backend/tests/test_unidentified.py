from backend.app.workflow import graph
from backend.app.policy import default
from backend.app.oms import EXTERNAL


def test_no_candidate_has_unknown_disputed_amount():
    result = graph().invoke(dict(terms=EXTERNAL, candidates=[], rules=default()))
    assert result["outcome"] == "UNRECOGNIZED_TRADE"
    assert result["risk"]["disputed_amount"] is None
    assert result["risk"]["currency"] is None
