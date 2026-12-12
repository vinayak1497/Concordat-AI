from decimal import Decimal
from uuid import UUID
import json
from fastapi import Depends,HTTPException
from pydantic import BaseModel,Field,field_validator
from . import db
from .security import analyst,manager,desk,authorized_write,require_current_maker
from .settings import settings

class Policy(BaseModel):
    min_score:float=Field(ge=.8,le=1)
    min_margin:float=Field(ge=.01,le=.5)
    fx_rate_tolerance:Decimal=Field(ge=0,le=Decimal(".001"),max_digits=9,decimal_places=8)
    counterparty_risks:dict[str,int]=Field(default_factory=dict,max_length=300)
    @field_validator("counterparty_risks")
    @classmethod
    def validate_parties(cls,values):
        if any(not k or len(k)>120 or not 0<=v<=100 for k,v in values.items()):raise ValueError("Use named counterparties and risk scores from zero to 100")
        return {k.strip().upper():v for k,v in values.items()}

class Change(BaseModel):
    base_version:int=Field(ge=1)
    policy:Policy
    reason:str=Field(min_length=5,max_length=500)
class Review(BaseModel):
    accept:bool
    reason:str=Field(min_length=5,max_length=500)

def default():
    return {"version":1,"policy":Policy(min_score=settings().matching_min_score,min_margin=settings().matching_min_margin,fx_rate_tolerance=0).model_dump(mode="json")}
def active(c,org):
    return db.one(c,"select version,policy from concordat.rule_changes where org=:org and decision='APPROVED' order by version desc limit 1",org=org) or default()

def register(app,p):
    @app.get(p+"/policies")
    def policies(user=Depends(desk)):
        with db.engine().begin() as c:
            return {"active":active(c,user["org"]),"changes":db.rows(c,"select id,base_version,version,policy,reason,decision,review_reason from concordat.rule_changes where org=:org order by created_at desc limit 30",org=user["org"])}
    @app.post(p+"/policies")
    def propose(body:Change,user=Depends(analyst)):
        with authorized_write(user,"analyst") as c:
            if active(c,user["org"])["version"]!=body.base_version:raise HTTPException(409,"Refresh the active rules")
            row=db.one(c,"insert into concordat.rule_changes(org,base_version,maker,policy,reason) values(:org,:base,:uid,cast(:policy as jsonb),:reason) returning id",org=user["org"],uid=user["id"],base=body.base_version,policy=body.policy.model_dump_json(),reason=body.reason)
            db.event(c,user,"policy.proposed",row["id"],reason=body.reason)
        return row
    @app.post(p+"/policies/{id}/review")
    def review(id:UUID,body:Review,user=Depends(manager)):
        with authorized_write(user,"operations_manager") as c:
            db.one(c,"select pg_advisory_xact_lock(hashtext(:org))",org=str(user["org"]))
            row=db.one(c,"select * from concordat.rule_changes where org=:org and id=:id for update",org=user["org"],id=id)
            if not row:raise HTTPException(404,"Unknown proposal")
            if row["maker"]==user["id"]:raise HTTPException(403,"Independent checker required")
            version=active(c,user["org"])["version"]
            if row["decision"]!="PENDING" or (body.accept and version!=row["base_version"]):raise HTTPException(409,"Proposal already decided or based on obsolete rules")
            if body.accept: require_current_maker(c,user,row)
            decision="APPROVED" if body.accept else "REJECTED"
            db.one(c,"update concordat.rule_changes set version=:v,decision=:d,checker=:uid,review_reason=:r where id=:id returning id",v=version+1 if body.accept else None,d=decision,uid=user["id"],r=body.reason,id=id)
            db.event(c,user,"policy.reviewed",id,decision=decision,reason=body.reason)
        return {"decision":decision}

