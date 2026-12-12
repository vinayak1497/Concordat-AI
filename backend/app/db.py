import json
from contextvars import ContextVar
from functools import lru_cache

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from .settings import settings

request_id = ContextVar("request_id", default=None)


@lru_cache
def engine():
    url = make_url(settings().database_url.get_secret_value()).set(
        drivername="postgresql+psycopg"
    )
    return create_engine(
        url,
        pool_size=2,
        max_overflow=1,
        pool_pre_ping=True,
        connect_args={"prepare_threshold": None, "connect_timeout": 8},
    )


def rows(c, sql, **kw):
    return [dict(r) for r in c.execute(text(sql), kw).mappings()]


def one(c, sql, **kw):
    return next(iter(rows(c, sql, **kw)), None)


def event(c, user, name, entity=None, **detail):
    c.execute(
        text(
            "insert into concordat.events(org,actor,role,event,entity,detail) values(:org,:actor,:role,:name,:entity,cast(:detail as jsonb))"
        ),
        {
            "org": user["org"],
            "actor": user["id"],
            "role": user.get("role") or "pending",
            "name": name,
            "entity": entity,
            "detail": json.dumps(detail, default=str),
        },
    )


def security_event(c, org, actor, target, event, reason=None):
    one(
        c,
        """insert into concordat.security_events(org,actor,target,event,reason,correlation_id)
             values(:org,:actor,:target,:event,:reason,:correlation) returning id""",
        org=org,
        actor=actor,
        target=target,
        event=event,
        reason=reason,
        correlation=request_id.get(),
    )


def reserve(provider, period, units, cap):
    if units > cap or units < 1:
        return False
    with engine().begin() as c:
        return bool(
            one(
                c,
                "insert into concordat.usage values(:p,:d,:n) on conflict(provider,period) do update set units=concordat.usage.units+:n where concordat.usage.units+:n<=:cap returning units",
                p=provider,
                d=period,
                n=units,
                cap=cap,
            )
        )
