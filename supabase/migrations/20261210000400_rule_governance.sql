create table concordat.rule_changes (
 id uuid primary key default gen_random_uuid(),org uuid not null references concordat.organizations,base_version integer not null,
 version integer,policy jsonb not null,reason text not null,maker uuid not null references concordat.profiles,checker uuid references concordat.profiles,
 decision text not null default 'PENDING',review_reason text,created_at timestamptz default now(),
 check(checker is distinct from maker),unique(org,version)
);
alter table concordat.rule_changes enable row level security;
revoke all on concordat.rule_changes from public,anon,authenticated;

