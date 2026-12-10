-- On-demand and scheduled sweeps share one idempotent escalation transition.
create function concordat.escalate_due_cases() returns bigint
language sql set search_path='' as $$
 with due as (
   select id from concordat.cases
   where state in ('ASSIGNED','UNDER_INVESTIGATION','AWAITING_COUNTERPARTY')
     and terms->>'settlement_date' < (now() at time zone 'UTC')::date::text
     and not exists(select 1 from concordat.events e where e.entity=cases.id and e.event='sla.overdue')
   order by created_at limit 100 for update skip locked
 ), changed as (
   update concordat.cases c set state='ESCALATED',updated_at=now()
   from due where c.id=due.id returning c.id,c.org
 ), logged as (
   insert into concordat.events(org,role,event,entity,detail)
   select org,'automation','sla.overdue',id,'{"reason":"Settlement deadline passed"}'::jsonb from changed returning id
 ) select count(*) from logged;
$$;
revoke all on function concordat.escalate_due_cases() from public,anon,authenticated;
create extension if not exists pg_cron;
select cron.schedule('concordat-overdue-exceptions','17 * * * *','select concordat.escalate_due_cases()');
