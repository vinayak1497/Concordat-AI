import csv, io
from fastapi import Depends, HTTPException
from fastapi.responses import Response
from .security import manager
from . import db


def register(app, prefix):
    @app.get(prefix + "/team")
    def team(user=Depends(manager)):
        with db.engine().begin() as c:
            return db.rows(
                c,
                "select p.id,p.full_name,count(a.id) filter(where a.state<>'RESOLVED') as open_cases from concordat.profiles p left join concordat.cases a on a.assignee=p.id where p.org=:org and p.role='analyst' and p.status='APPROVED' group by p.id order by p.full_name",
                org=user["org"],
            )

    @app.get(prefix + "/reports/{kind}")
    def report(kind: str, user=Depends(manager)):
        with db.engine().begin() as c:
            rows = db.rows(
                c,
                "select outcome,state,count(*) as total from concordat.cases where org=:org group by outcome,state order by outcome,state",
                org=user["org"],
            )
        if kind == "csv":
            b = io.StringIO()
            w = csv.DictWriter(b, fieldnames=["outcome", "state", "total"])
            w.writeheader()
            w.writerows(rows)
            return Response(b.getvalue(), media_type="text/csv")
        if kind != "pdf":
            raise HTTPException(404, "Choose CSV or PDF")
        from reportlab.pdfgen.canvas import Canvas

        b = io.BytesIO()
        pdf = Canvas(b)
        pdf.drawString(50, 790, "Concordat AI | Operational report")
        for i, row in enumerate(rows):
            pdf.drawString(
                50, 755 - i * 18, f"{row['outcome']} / {row['state']}: {row['total']}"
            )
        pdf.save()
        return Response(b.getvalue(), media_type="application/pdf")
