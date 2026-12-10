create schema concordat;
revoke all on schema concordat from public, anon, authenticated;
create extension if not exists pgmq;
create table concordat.organizations(id uuid primary key default gen_random_uuid(), name text not null unique);
insert into concordat.organizations(id,name) values ('00000000-0000-4000-8000-000000000001','Concordat demonstration desk');
create table concordat.profiles (
 id uuid primary key references auth.users(id), full_name text not null, email text not null, employee_id text not null,
 department text not null, requested_role text not null check(requested_role in ('analyst','operations_manager','administrator')),
 role text check(role in ('analyst','operations_manager','administrator')),status text not null default 'PENDING' check(status in ('PENDING','APPROVED','SUSPENDED','REJECTED')),
 org uuid not null default '00000000-0000-4000-8000-000000000001' references concordat.organizations,
 created_at timestamptz not null default now(),check(status<>'APPROVED' or role is not null)
);
create function concordat.register() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_user_meta_data->>'application'='concordat' then
 insert into concordat.profiles(id,full_name,email,employee_id,department,requested_role)
 values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),120),new.email,left(coalesce(new.raw_user_meta_data->>'employee_id',''),80),left(coalesce(new.raw_user_meta_data->>'department',''),120),new.raw_user_meta_data->>'requested_role');
 end if;
 return new;
end $$;
create trigger concordat_registration after insert on auth.users for each row execute function concordat.register();
create table concordat.trades(id uuid primary key default gen_random_uuid(),org uuid not null references concordat.organizations, reference text not null,instrument text not null,counterparty text not null,trade_date date not null,terms jsonb not null,source text not null,version integer not null default 1,created_at timestamptz not null default now(),unique(org,reference,version));
create index candidate_by_date on concordat.trades(org,trade_date);
create index candidate_by_party on concordat.trades(org,counterparty,instrument,trade_date);
create table concordat.documents(id uuid primary key default gen_random_uuid(), org uuid not null references concordat.organizations,owner_id uuid not null references concordat.profiles, name text not null,sha text not null,path text not null,state text not null default 'QUEUED',attempts int not null default 0, error text, original jsonb,provider text,evidence jsonb,created_at timestamptz not null default now(),unique(org,sha));
create table concordat.cases(id uuid primary key default gen_random_uuid(),org uuid not null references concordat.organizations,document_id uuid unique not null references concordat.documents,trade_id uuid references concordat.trades,assignee uuid references concordat.profiles,outcome text not null,state text not null,terms jsonb not null,result jsonb not null,revision integer not null default 1,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index cases_by_desk on concordat.cases(org,assignee,state);
create table concordat.approvals(id uuid primary key default gen_random_uuid(),case_id uuid not null references concordat.cases,maker uuid not null references concordat.profiles,checker uuid references concordat.profiles,revision integer not null,terms jsonb not null,trade_id uuid not null references concordat.trades,reason text not null,decision text not null default 'PENDING',review_note text,created_at timestamptz default now(),check(checker is distinct from maker));
create unique index pending_proposal on concordat.approvals(case_id) where decision='PENDING';
create table concordat.events(id bigint generated always as identity primary key,org uuid not null references concordat.organizations,actor uuid references concordat.profiles,role text not null,event text not null,entity uuid,detail jsonb not null default '{}',created_at timestamptz not null default now());
create index case_history on concordat.events(org,entity,id);
create function concordat.immutable() returns trigger language plpgsql as $$ begin raise exception 'Immutable record'; end $$;
create trigger immutable_event before update or delete on concordat.events for each row execute function concordat.immutable();
create trigger immutable_trade before update or delete on concordat.trades for each row execute function concordat.immutable();
create table concordat.aliases(org uuid references concordat.organizations,alias text not null,canonical text not null,approval uuid not null references concordat.approvals,active boolean not null default true,primary key(org,alias));
create table concordat.usage(provider text,period text,units integer not null,primary key(provider,period));
create table concordat.oms_receipts(trade_id uuid primary key references concordat.trades,case_id uuid not null references concordat.cases,at timestamptz default now());
select pgmq.create('concordat_00000000000040008000000000000001');
-- Private API schema. Browser roles have no table or function privileges.
do $$ declare t record; begin
 for t in select tablename from pg_tables where schemaname='concordat' loop
 execute format('alter table concordat.%I enable row level security',t.tablename);
 end loop;
end $$;
revoke all on all tables in schema concordat from public,anon,authenticated;
revoke all on all functions in schema concordat from public,anon,authenticated;
insert into storage.buckets(id,name,public) values ('external-confirmations','external-confirmations',false),('trade-evidence','trade-evidence',false),('internal-imports','internal-imports',false),('generated-confirmations','generated-confirmations',false) on conflict(id) do nothing;

