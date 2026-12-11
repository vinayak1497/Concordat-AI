create table concordat.desk_models (
    org uuid primary key references concordat.organizations,
    weights jsonb not null,
    report jsonb not null,
    updated_at timestamptz not null default now()
);
alter table concordat.desk_models enable row level security;
revoke all on concordat.desk_models from public, anon, authenticated;
