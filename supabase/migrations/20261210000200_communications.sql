create table concordat.outbox (
 id uuid primary key default gen_random_uuid(),
 org uuid not null references concordat.organizations,
 case_id uuid not null references concordat.cases,
 body text not null, state text not null default 'PENDING',
 attempts integer not null default 0, created_at timestamptz not null default now()
);
create index pending_delivery on concordat.outbox(org,state,created_at);
create table concordat.webhook_receipts(id uuid primary key, message_id uuid not null references concordat.outbox,received_at timestamptz not null default now());
alter table concordat.outbox enable row level security;
alter table concordat.webhook_receipts enable row level security;
revoke all on concordat.outbox,concordat.webhook_receipts from public,anon,authenticated;

