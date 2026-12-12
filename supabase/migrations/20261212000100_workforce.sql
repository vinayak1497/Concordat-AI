-- All existing Auth UUIDs remain available for historical actor references.
drop trigger concordat_registration on auth.users;
drop function concordat.register();
alter table concordat.organizations add column code text unique check(code=upper(trim(code))),
 add column active boolean not null default true;
insert into concordat.organizations(name,code) values ('Nixa Bank','NIXA');

create table concordat.employee_directory (
 id uuid primary key default gen_random_uuid(), org uuid not null references concordat.organizations,
 employee_id text not null check(employee_id ~ '^[A-Z0-9_-]{1,40}$'),
 corporate_email text not null unique check(corporate_email=lower(trim(corporate_email)) and length(corporate_email)<=254 and position('@' in corporate_email)>1),
 full_name text not null check(length(trim(full_name)) between 1 and 120),
 department text not null, designation text not null, business_unit text, joining_date date not null,
 employment_status text not null check(employment_status in ('active','on_leave','terminated')),
 eligible_roles text[] not null check(eligible_roles <@ array['administrator','analyst','operations_manager'] and array_position(eligible_roles,null) is null),
 version bigint not null default 1, updated_at timestamptz not null default now(),
 unique(org,employee_id), unique(org,id)
);
alter table concordat.profiles drop constraint profiles_status_check,
 alter column requested_role drop not null, alter column status drop default,
 add column employee_directory_id uuid unique,
 add column access_version bigint not null default 1,
 add column session_cutoff timestamptz not null default now(),
 add column bound_factor uuid,
 add column provisioned_by uuid, add column approved_by uuid,
 add column access_granted_at timestamptz, add column activated_at timestamptz,
 add column updated_at timestamptz not null default now(),
 add column status_reason text,
 add unique(org,id),
 add foreign key(org,employee_directory_id) references concordat.employee_directory(org,id),
 add foreign key(org,provisioned_by) references concordat.profiles(org,id),
 add foreign key(org,approved_by) references concordat.profiles(org,id);
create table concordat.legacy_access as select id,org,role,status,requested_role,now() as archived_at from concordat.profiles;
update concordat.profiles set status='QUARANTINED',status_reason='Legacy identity requires verified HR reconciliation';
alter table concordat.profiles add check(status in ('PENDING_ACTIVATION','APPROVED','SUSPENDED','REVOKED','QUARANTINED')),
 add check(status not in ('APPROVED','PENDING_ACTIVATION') or (employee_directory_id is not null and role is not null));

create table concordat.access_requests (
 id uuid primary key default gen_random_uuid(), org uuid not null, employee uuid not null,
 action text not null check(action in ('provision','role_change','reactivate','sensitive_recovery')),
 requested_role text not null check(requested_role in ('administrator','operations_manager','analyst')),
 reason text not null check(length(trim(reason)) between 5 and 500),
 employee_version bigint not null, profile_version bigint not null,
 maker uuid not null, checker uuid, decision text not null default 'pending' check(decision in ('pending','approved','rejected','cancelled','expired')),
 created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '7 days',
 reviewed_at timestamptz, review_note text, unique(org,id),
 check(checker is distinct from maker), check((checker is not null)=(decision in ('approved','rejected'))),
 foreign key(org,employee) references concordat.employee_directory(org,id),
 foreign key(org,maker) references concordat.profiles(org,id), foreign key(org,checker) references concordat.profiles(org,id)
);
create unique index one_open_access_request on concordat.access_requests(employee) where decision='pending';
create index access_review_queue on concordat.access_requests(org,decision,created_at);
create table concordat.bootstrap_seats(
 org uuid not null, seat integer not null check(seat in(1,2)), employee uuid not null unique,
 primary key(org,seat), foreign key(org,employee) references concordat.employee_directory(org,id)
);
create table concordat.provisioning_jobs(
 id uuid primary key default gen_random_uuid(), org uuid not null, employee uuid not null,
 request uuid unique, bootstrap_employee uuid unique references concordat.bootstrap_seats(employee),
 check((request is null)=(bootstrap_employee is not null)), check(bootstrap_employee is null or employee=bootstrap_employee),
 foreign key(org,request) references concordat.access_requests(org,id),
 foreign key(org,employee) references concordat.employee_directory(org,id),
 state text not null default 'queued' check(state in ('queued','sending','done','exception')),
 attempts integer not null default 0, error_code text, auth_uid uuid references auth.users, updated_at timestamptz not null default now()
);
create table concordat.security_events(
 id bigint generated always as identity primary key, org uuid references concordat.organizations, actor uuid, target uuid,
 event text not null, reason text, created_at timestamptz not null default now(),
 foreign key(org,actor) references concordat.profiles(org,id)
);
create trigger immutable_security before update or delete on concordat.security_events for each row execute function concordat.immutable();
create trigger immutable_bootstrap before update or delete on concordat.bootstrap_seats for each row execute function concordat.immutable();
create function concordat.guard_request() returns trigger language plpgsql set search_path='' as $$
begin
 if old.decision <> 'pending' or new.decision='pending' or
 (to_jsonb(new)-array['decision','checker','reviewed_at','review_note']) is distinct from
 (to_jsonb(old)-array['decision','checker','reviewed_at','review_note']) then raise exception 'Request is immutable'; end if;
 return new;
end $$;
create trigger guard_request before update on concordat.access_requests for each row execute function concordat.guard_request();
create trigger retain_request before delete on concordat.access_requests for each row execute function concordat.immutable();

create function concordat.employee_changed() returns trigger language plpgsql set search_path='' as $$
declare target uuid;
begin
 if (old.id,old.org,old.employee_id) is distinct from (new.id,new.org,new.employee_id) then raise exception 'Immutable workforce identity'; end if;
 new.version=old.version+1;
 new.updated_at=clock_timestamp();
 update concordat.access_requests set decision='cancelled',reviewed_at=now(),review_note='HR record changed' where employee=new.id and decision='pending';
 update concordat.profiles set full_name=new.full_name,department=new.department,updated_at=now() where employee_directory_id=new.id;
 update concordat.profiles set status=case when new.employment_status='terminated' then 'REVOKED' when new.corporate_email<>email then 'QUARANTINED' else 'SUSPENDED' end,
 access_version=access_version+1,session_cutoff=clock_timestamp(),status_reason='HR identity or eligibility changed'
 where employee_directory_id=new.id and (new.employment_status<>'active' or not(role=any(new.eligible_roles)) or new.corporate_email<>email) returning id into target;
 if target is not null then
 update concordat.cases set assignee=null where assignee=target and state<>'RESOLVED';
 end if;
 insert into concordat.security_events(org,target,event) values(new.org,new.id,'hr.changed');
 return new;
end $$;
create trigger hr_lifecycle before update on concordat.employee_directory for each row execute function concordat.employee_changed();

-- An admin invite is bound only during creation, never by adopting a matching pre-existing email.
create function concordat.bind_invitation() returns trigger language plpgsql security definer set search_path='' as $$
declare j concordat.provisioning_jobs; e concordat.employee_directory; r concordat.access_requests; grant_role text;
begin
 if new.invited_at is null or (tg_op='UPDATE' and old.invited_at is not null) then return new; end if;
 select * into j from concordat.provisioning_jobs where id::text=new.raw_user_meta_data->>'workforce_invitation' and state='sending' and new.created_at>=updated_at for update;
 if not found then return new; end if;
 select * into strict e from concordat.employee_directory where id=j.employee and org=j.org and corporate_email=lower(new.email) and employment_status='active' and joining_date<=current_date for update;
 if j.request is not null then
 select * into strict r from concordat.access_requests where id=j.request and org=j.org and employee=e.id and decision='approved' and action='provision' and employee_version=e.version and expires_at>now();
 if (select count(*) from concordat.viable_admins where org=e.org and id in(r.maker,r.checker))<>2 then raise exception 'Approval unavailable'; end if;
 grant_role=r.requested_role;
 else grant_role='administrator'; end if;
 if not(grant_role=any(e.eligible_roles)) or not exists(select 1 from concordat.organizations where id=e.org and active) then raise exception 'Access unavailable'; end if;
 insert into concordat.profiles(id,org,employee_directory_id,employee_id,full_name,email,department,role,status,provisioned_by,approved_by,access_granted_at)
 values(new.id,e.org,e.id,e.employee_id,e.full_name,e.corporate_email,e.department,grant_role,'PENDING_ACTIVATION',r.maker,r.checker,now());
 update concordat.provisioning_jobs set auth_uid=new.id,state='done',updated_at=now() where id=j.id;
 insert into concordat.security_events(org,target,event) values(e.org,e.id,'invitation.bound');
 return new;
end $$;
create trigger workforce_invitation after insert or update of invited_at on auth.users for each row execute function concordat.bind_invitation();

create view concordat.viable_admins with (security_invoker=true) as
 select p.org,p.id from concordat.profiles p join concordat.employee_directory e on e.id=p.employee_directory_id
 join concordat.organizations o on o.id=p.org and o.active
 join auth.users u on u.id=p.id and lower(u.email)=e.corporate_email and u.email_confirmed_at is not null
 join auth.mfa_factors f on f.id=p.bound_factor and f.user_id=p.id and f.status='verified'
 where p.status='APPROVED' and p.role='administrator' and p.email=e.corporate_email and p.role=any(e.eligible_roles)
 and e.employment_status='active' and e.joining_date<=current_date and (u.banned_until is null or u.banned_until<=now());

create function concordat.credentials_changed() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.encrypted_password is distinct from old.encrypted_password or new.email is distinct from old.email then
 update concordat.profiles set session_cutoff=clock_timestamp(),access_version=access_version+1,updated_at=now(),
 status=case when lower(new.email) is distinct from email then 'QUARANTINED' else status end where id=new.id;
 end if;
 return new;
end $$;
create trigger workforce_credentials after update of encrypted_password,email on auth.users for each row execute function concordat.credentials_changed();

do $$ declare t text; begin
 foreach t in array array['employee_directory','legacy_access','access_requests','bootstrap_seats','provisioning_jobs','security_events'] loop
 execute format('alter table concordat.%I enable row level security',t);
 end loop;
end $$;
revoke all on all tables in schema concordat from public,anon,authenticated;
revoke all on all functions in schema concordat from public,anon,authenticated;
alter default privileges in schema concordat revoke execute on functions from public;
