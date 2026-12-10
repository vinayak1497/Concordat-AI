"""Idempotent synthetic OMS snapshot import to the demonstration desk."""
import json
from sqlalchemy import text
from backend.app import db
from backend.app.oms import simulated
from backend.app.finance import normalize,validate_terms
from backend.app.settings import settings
ORG="00000000-0000-4000-8000-000000000001"
def run(count):
    if not 1<=count<=10000: raise ValueError("Use between 1 and 10000 synthetic trades")
    data=[normalize(simulated(i)) for i in range(count)]
    if any(validate_terms(t) for t in data):raise ValueError("Generated source trade failed validation")
    with db.engine().begin() as c:
        changed=db.one(c,"""with fresh as (insert into concordat.trades(org,reference,instrument,counterparty,trade_date,terms,source)
            select :org,t->>'reference',t->>'instrument',t->>'counterparty',(t->>'trade_date')::date,t,'Simulated OMS'
            from jsonb_array_elements(cast(:data as jsonb)) t on conflict(org,reference,version) do nothing returning id)
            select count(*) as added from fresh""",org=ORG,data=json.dumps(data))
        db.event(c,{"org":ORG,"id":None,"role":"simulated_oms"},"oms.seeded",count=changed["added"])
    print("Synthetic OMS trades added:",changed["added"])
if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser();parser.add_argument("--count",type=int,default=1000);run(parser.parse_args().count)

