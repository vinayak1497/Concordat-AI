"""Preflight email attachments before writing a message and its children in one transaction."""

import hashlib, io, json, uuid
from email import policy
from email.parser import BytesParser
from pathlib import Path
from . import db, services
from .extract import validate_file, TYPES
from .settings import settings
from .security import authorized_write


def children(name, data):
    ext = Path(name).suffix.lower()
    if ext == ".eml":
        msg = BytesParser(policy=policy.default).parsebytes(data)
        parts = [
            (a.get_filename() or "attachment", a.get_payload(decode=True))
            for a in msg.iter_attachments()
        ]
    elif ext == ".msg":
        import extract_msg

        with extract_msg.Message(io.BytesIO(data)) as msg:
            parts = [
                (a.longFilename or a.shortFilename or "attachment", a.data)
                for a in msg.attachments
            ]
    else:
        return []
    if len(parts) > 10:
        raise ValueError("Email attachment limit is ten")
    for n, b in parts:
        if not isinstance(b, bytes) or Path(n).suffix.lower() in (".eml", ".msg"):
            raise ValueError("Nested messages require separate review")
        validate_file(n, b)
    return parts


def enqueue(c, user, name, data, queue, container=False):
    ext = validate_file(name, data)
    sha = hashlib.sha256(data).hexdigest()
    id = uuid.uuid4()
    path = f"{user['org']}/{sha}{ext}"
    doc = db.one(
        c,
        "insert into concordat.documents(id,org,owner_id,name,sha,path,state) values(:id,:org,:owner,:name,:sha,:path,:state) on conflict(org,sha) do nothing returning id",
        id=id,
        org=user["org"],
        owner=user["id"],
        name=Path(name).name[:180],
        sha=sha,
        path=path,
        state="CONTAINER" if container else "QUEUED",
    )
    if not doc:
        existing = db.one(
            c,
            "select id from concordat.documents where org=:org and sha=:sha",
            org=user["org"],
            sha=sha,
        )
        db.event(c, user, "document.duplicate", existing["id"])
        return existing["id"], "DUPLICATE"
    services.save(settings().storage_external_bucket, path, data, TYPES[ext])
    if not container:
        db.one(
            c,
            "select pgmq.send(:q,cast(:msg as jsonb))",
            q=queue,
            msg=json.dumps({"id": str(id)}),
        )
    db.event(c, user, "document.received", id, filename=name)
    return id, "CONTAINER" if container else "QUEUED"


def ingest(user, name, data, queue):
    attachments = children(name, data)
    with authorized_write(user,"analyst") as c:
        id, state = enqueue(c, user, name, data, queue, bool(attachments))
        if state == "DUPLICATE":
            return {"state": state}
        for filename, content in attachments:
            child, _ = enqueue(c, user, filename, content, queue)
            db.one(
                c,
                "insert into concordat.document_links(parent_id,child_id) values(:parent,:child) on conflict do nothing returning child_id",
                parent=id,
                child=child,
            )
    return {"id": id, "state": state, "attachments": len(attachments)}
