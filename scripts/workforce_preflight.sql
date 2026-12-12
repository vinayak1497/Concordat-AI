-- Read-only, aggregate inventory for a restored copy before the IAM migrations.
begin read only;
select status,role,requested_role,count(*) from concordat.profiles group by 1,2,3 order by 1,2,3;
select 'duplicate legacy mailbox groups' as finding,count(*) from (
 select lower(trim(email)) from concordat.profiles group by 1 having count(*)>1
) d
union all select 'duplicate workforce number groups',count(*) from (
 select org,upper(trim(employee_id)) from concordat.profiles group by 1,2 having count(*)>1
) d
union all select 'profile without Auth user',count(*) from concordat.profiles p left join auth.users u on u.id=p.id where u.id is null
union all select 'unmapped Auth users',count(*) from auth.users u left join concordat.profiles p on u.id=p.id where p.id is null
union all select 'mismatched profile and Auth email',count(*) from concordat.profiles p join auth.users u on u.id=p.id where lower(trim(p.email)) is distinct from lower(u.email)
union all select 'document owner or path',count(*) from concordat.documents d join concordat.profiles p on p.id=d.owner_id
 where p.org<>d.org or split_part(d.path,'/',1)<>d.org::text or d.path !~ '^[0-9a-f-]+/[a-f0-9]{64}\.[A-Za-z0-9]+$'
union all select 'case links',count(*) from concordat.cases c join concordat.documents d on c.document_id=d.id
 left join concordat.trades t on c.trade_id=t.id left join concordat.profiles p on c.assignee=p.id
 where c.org<>d.org or c.org<>t.org or c.org<>p.org
union all select 'approval links',count(*) from concordat.approvals a join concordat.cases c on c.id=a.case_id
 join concordat.profiles m on m.id=a.maker left join concordat.profiles k on k.id=a.checker join concordat.trades t on a.trade_id=t.id
 where c.org<>m.org or c.org<>k.org or c.org<>t.org
union all select 'receipt links',count(*) from concordat.oms_receipts r join concordat.cases c on c.id=r.case_id
 join concordat.trades t on r.trade_id=t.id where c.org<>t.org
union all select 'source links',count(*) from concordat.document_links l join concordat.documents p on p.id=l.parent_id
 join concordat.documents d on d.id=l.child_id where p.org<>d.org
union all select 'outbox',count(*) from concordat.outbox o join concordat.cases c on c.id=o.case_id where o.org<>c.org
union all select 'historical actors',count(*) from concordat.events e join concordat.profiles p on p.id=e.actor where e.org<>p.org
union all select 'rules',count(*) from concordat.rule_changes r join concordat.profiles p on p.id in(r.maker,r.checker) where r.org<>p.org
union all select 'aliases',count(*) from concordat.aliases a join concordat.approvals p on p.id=a.approval join concordat.cases c on c.id=p.case_id where a.org<>c.org;
select n.nspname,t.relname,t.relrowsecurity,t.relacl from pg_class t join pg_namespace n on t.relnamespace=n.oid
 where n.nspname='concordat' and t.relkind in ('r','v');
select schemaname,tablename,policyname,roles,cmd from pg_policies where schemaname in ('concordat','storage');
select id,public from storage.buckets;
select schemaname,tablename from pg_publication_tables where schemaname in ('concordat','storage');
rollback;
