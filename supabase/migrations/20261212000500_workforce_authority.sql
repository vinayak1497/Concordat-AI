-- Existing pending proposals lack trustworthy maker-version evidence. Return and reissue them.
alter table concordat.approvals add column maker_version bigint;
alter table concordat.rule_changes add column maker_version bigint;
alter table concordat.access_requests add column maker_version bigint, add column checker_version bigint;

create function concordat.record_maker() returns trigger language plpgsql set search_path='' as $$
begin
 select access_version into strict new.maker_version from concordat.profiles
 where id=new.maker and status='APPROVED'
 and role=case when tg_table_name='access_requests' then 'administrator' else 'analyst' end;
 return new;
end $$;
create trigger approval_authority before insert on concordat.approvals for each row execute function concordat.record_maker();
create trigger policy_authority before insert on concordat.rule_changes for each row execute function concordat.record_maker();
create trigger iam_authority before insert on concordat.access_requests for each row execute function concordat.record_maker();

create or replace function concordat.guard_request() returns trigger language plpgsql set search_path='' as $$
begin
 if old.decision <> 'pending' or new.decision='pending' or
 (to_jsonb(new)-array['decision','checker','reviewed_at','review_note']) is distinct from
 (to_jsonb(old)-array['decision','checker','reviewed_at','review_note']) then raise exception 'Request is immutable'; end if;
 if new.decision in ('approved','rejected') then
   select access_version into strict new.checker_version from concordat.profiles where id=new.checker and org=new.org
   and employee_directory_id<>new.employee and status='APPROVED' and role='administrator';
 end if;
 return new;
end $$;

-- Persisted proposal approval requires continuous maker eligibility. A manager can still return it.
create view concordat.current_analysts with (security_invoker=true) as
 select p.id,p.org,p.access_version from concordat.profiles p
 join concordat.organizations o on p.org=o.id and o.active
 join concordat.employee_directory e on e.id=p.employee_directory_id and e.org=p.org
 join auth.users u on u.id=p.id and lower(u.email)=e.corporate_email and u.email_confirmed_at is not null
 join auth.mfa_factors f on f.id=p.bound_factor and f.user_id=p.id and f.status='verified' and f.factor_type='totp'
 where p.status='APPROVED' and p.role='analyst' and p.role=any(e.eligible_roles)
 and p.email=e.corporate_email and e.employment_status='active' and e.joining_date<=current_date
 and (u.banned_until is null or u.banned_until<=now());
revoke all on concordat.current_analysts from public,anon,authenticated;
revoke all on all functions in schema concordat from public,anon,authenticated;
