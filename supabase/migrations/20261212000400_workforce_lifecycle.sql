-- Provider disablement is reconciled independently of the immediate local access cutoff.
create table concordat.auth_disablement (
 profile uuid primary key references concordat.profiles,
 applied_until timestamptz, attempts integer not null default 0,
 next_attempt timestamptz not null default now(), error_code text
);
alter table concordat.auth_disablement enable row level security;
revoke all on concordat.auth_disablement from public,anon,authenticated;

create function concordat.profile_changed() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status='REVOKED' then
   insert into concordat.auth_disablement(profile) values(new.id)
   on conflict(profile) do update set next_attempt=now(),attempts=0;
 end if;
 if new.status in ('SUSPENDED','REVOKED','QUARANTINED') or old.role is distinct from new.role then
   update concordat.cases set assignee=null where assignee=new.id and state<>'RESOLVED';
   update concordat.access_requests set decision='cancelled',reviewed_at=now(),review_note='Initiator access changed'
    where maker=new.id and decision='pending';
 end if;
 insert into concordat.security_events(org,target,event,reason)
 values(new.org,new.employee_directory_id,'account.access_changed',concat(old.status,' to ',new.status,' / ',new.role));
 return new;
end $$;
create trigger workforce_state_changed after update of status,role on concordat.profiles
 for each row when (old.status is distinct from new.status or old.role is distinct from new.role)
 execute function concordat.profile_changed();

-- Snapshot the actor role, including offline and provider writes, without accepting it from a client.
alter table concordat.security_events add column actor_role text;
create function concordat.describe_actor() returns trigger language plpgsql set search_path='' as $$
begin
 if new.actor is not null then
  select role into new.actor_role from concordat.profiles where id=new.actor and org=new.org;
 else
  new.actor_role=case when new.event like 'hr.%' then 'hr_import' when new.event like 'password.%' then 'auth' else 'system' end;
 end if;
 return new;
end $$;
create trigger security_actor before insert on concordat.security_events for each row execute function concordat.describe_actor();

create function concordat.freeze_decision() returns trigger language plpgsql set search_path='' as $$
begin
 if old.decision<>'PENDING' or new.decision='PENDING' or new.checker is null or old.maker=new.checker then
    raise exception 'Independent decision required';
 end if;
 if tg_table_name='approvals' then
  if (to_jsonb(new)-array['checker','decision','review_note']) is distinct from
     (to_jsonb(old)-array['checker','decision','review_note']) then raise exception 'Frozen financial proposal'; end if;
 else
  if (to_jsonb(new)-array['checker','decision','review_reason','version']) is distinct from
     (to_jsonb(old)-array['checker','decision','review_reason','version']) then raise exception 'Frozen rule proposal'; end if;
 end if;
 return new;
end $$;
create trigger freeze_trade_approval before update on concordat.approvals for each row execute function concordat.freeze_decision();
create trigger freeze_rule_approval before update on concordat.rule_changes for each row execute function concordat.freeze_decision();
revoke all on all functions in schema concordat from public,anon,authenticated;
