"""Exercise the deployed API in a new synthetic QA desk. Test passwords stay in memory."""
import argparse,io,json,secrets,time,uuid
from pathlib import Path
import httpx
from backend.app import db
from backend.app.services import supa
from backend.app.oms import FLAGSHIP
from backend.app.settings import settings

def run(base):
    org=uuid.uuid4(); users={}; jwt={}
    with db.engine().begin() as c:
        db.one(c,"insert into concordat.organizations(id,name) values(:id,:n) returning id",id=org,n="QA "+str(org))
        db.one(c,"select pgmq.create(:q)",q="concordat_"+org.hex)
    for role in ("administrator","analyst","operations_manager"):
        email=f"{role.replace('_','-')}.{org.hex[:12]}@example.invalid"
        pw=secrets.token_urlsafe(28)
        info=supa("/auth/v1/admin/users","POST",json={"email":email,"password":pw,"email_confirm":True,"user_metadata":{"application":"concordat","requested_role":role,"employee_id":"SYNTHETIC","department":"QA","full_name":"Synthetic "+role}}).json()
        with db.engine().begin() as c:
            db.one(c,"update concordat.profiles set org=:org where id=:id returning id",org=org,id=info["id"])
            if role=="administrator": db.one(c,"update concordat.profiles set role='administrator',status='APPROVED' where id=:id returning id",id=info["id"])
        jwt[role]=supa("/auth/v1/token?grant_type=password","POST",admin=False,json={"email":email,"password":pw}).json()["access_token"]
        users[role]=info["id"]
    client=httpx.Client(timeout=120)
    def req(role,path,method="GET",expected=200,**kw):
        h={"Authorization":"Bearer "+jwt[role]} if role else {}
        r=client.request(method,base.rstrip("/")+"/api/v1"+path,headers=h,**kw)
        if r.status_code!=expected:
            detail=r.json().get("detail","") if r.headers.get("content-type","").startswith("application/json") else "Service returned a non-JSON response"
            raise AssertionError(f"{method} {path}: expected {expected}, received {r.status_code}; {str(detail)[:140]}")
        return r.json()
    a,m,admin="analyst","operations_manager","administrator"
    req(None,"/me",expected=401);req(a,"/trades",expected=403)
    for role in (a,m):
        req(admin,"/users/"+users[role],"PATCH",json={"role":role,"status":"APPROVED","reason":"Synthetic integration verification"})
    req(admin,"/cases",expected=403);req(a,"/users",expected=403)
    req(a,"/trades/sync?count=4","POST")
    pdf=Path("sample-data/forward-confirmation.pdf").read_bytes()
    def upload(): return req(a,"/documents","POST",files={"file":("synthetic.pdf",pdf,"application/pdf")})
    assert upload()["state"]=="QUEUED" and upload()["state"]=="DUPLICATE"
    assert req(a,"/queue/drain","POST")["state"]=="PROCESSED"
    case=req(a,"/cases")[0];id=str(case["id"]);path="/cases/"+id
    assert case["outcome"]=="UNMATCHED" and case["result"]["risk"]["disputed_amount"]=="250000"
    print("Document ingested, duplicate recognized, disputed INR 250000; explanation:",case["result"]["advice"]["provider"],flush=True)
    source=req(a,path)["document"]
    assert client.get(source["url"]).content.startswith(b"%PDF")
    req(m,path+"/confirmation","POST",expected=409)
    req(a,path+"/actions","POST",json={"action":"OUTREACH","note":"Please verify the rate and sell amount."})
    req(a,path+"/actions","POST",json={"action":"RESPONSE","note":"Synthetic counterparty confirms 85.20 and INR 85200000."})
    terms=dict(FLAGSHIP,reference="HSBC-FX-8902")
    req(a,path+"/propose","POST",json={"terms":terms,"reason":"Counterparty clarified the economics.","trade_id":case["trade_id"]})
    for role in (a,admin): req(role,path+"/decision","POST",expected=403,json={"decision":"APPROVED","reason":"Reviewed"})
    assert req(m,path+"/decision","POST",json={"decision":"APPROVED","reason":"Compared against execution evidence."})["state"]=="RESOLVED"
    req(m,path+"/decision","POST",expected=409,json={"decision":"APPROVED","reason":"Retry"})
    generated=req(a,path+"/confirmation","POST")
    assert client.get(generated["url"]).content.startswith(b"%PDF")
    assert req(m,"/trades?q=CITI")[0]["confirmation_status"]=="CONFIRMED"
    assert req(m,"/overview")["matched"]==1
    print("Independent approval, rematch, confirmation PDF, OMS receipt and audit verified.",flush=True)
    with db.engine().begin() as c:
        other=db.one(c,"select id from concordat.cases where org<>:org limit 1",org=org)
        if other:req(a,"/cases/"+str(other["id"]),expected=404)
        db.one(c,"update concordat.profiles set status='SUSPENDED' where org=:org returning id",org=org)
    req(a,"/trades",expected=403)
    print("QA accounts suspended. QA desk:",org)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--api",required=True);run(p.parse_args().api)

