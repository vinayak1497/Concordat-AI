-- Existing incongruent links abort the transaction for operator reconciliation.
select pgmq.create('concordat_' || replace(id::text,'-','')) from concordat.organizations where code='NIXA';
alter table concordat.trades add unique(org,id);
alter table concordat.documents add unique(org,id);
alter table concordat.cases add unique(org,id);
alter table concordat.approvals add column org uuid;
update concordat.approvals a set org=p.org from concordat.cases p where p.id=a.case_id;
alter table concordat.approvals alter column org set not null;
create function concordat.approvals_tenant() returns trigger language plpgsql set search_path='' as $$
begin
 select org into strict new.org from concordat.cases where id=new.case_id;
 return new;
end $$;
create trigger derive_tenant before insert or update on concordat.approvals for each row execute function concordat.approvals_tenant();
alter table concordat.oms_receipts add column org uuid;
update concordat.oms_receipts a set org=p.org from concordat.trades p where p.id=a.trade_id;
alter table concordat.oms_receipts alter column org set not null;
create function concordat.oms_receipts_tenant() returns trigger language plpgsql set search_path='' as $$
begin
 select org into strict new.org from concordat.trades where id=new.trade_id;
 return new;
end $$;
create trigger derive_tenant before insert or update on concordat.oms_receipts for each row execute function concordat.oms_receipts_tenant();
alter table concordat.document_links add column org uuid;
update concordat.document_links a set org=p.org from concordat.documents p where p.id=a.parent_id;
alter table concordat.document_links alter column org set not null;
create function concordat.document_links_tenant() returns trigger language plpgsql set search_path='' as $$
begin
 select org into strict new.org from concordat.documents where id=new.parent_id;
 return new;
end $$;
create trigger derive_tenant before insert or update on concordat.document_links for each row execute function concordat.document_links_tenant();
alter table concordat.approvals add foreign key(org,case_id) references concordat.cases(org,id);
alter table concordat.approvals add foreign key(org,trade_id) references concordat.trades(org,id);
alter table concordat.approvals add foreign key(org,maker) references concordat.profiles(org,id);
alter table concordat.approvals add foreign key(org,checker) references concordat.profiles(org,id);
alter table concordat.oms_receipts add foreign key(org,trade_id) references concordat.trades(org,id);
alter table concordat.oms_receipts add foreign key(org,case_id) references concordat.cases(org,id);
alter table concordat.document_links add foreign key(org,parent_id) references concordat.documents(org,id);
alter table concordat.document_links add foreign key(org,child_id) references concordat.documents(org,id);
alter table concordat.documents add foreign key(org,owner_id) references concordat.profiles(org,id);
alter table concordat.cases add foreign key(org,document_id) references concordat.documents(org,id);
alter table concordat.cases add foreign key(org,trade_id) references concordat.trades(org,id);
alter table concordat.cases add foreign key(org,assignee) references concordat.profiles(org,id);
alter table concordat.outbox add foreign key(org,case_id) references concordat.cases(org,id);
alter table concordat.events add foreign key(org,actor) references concordat.profiles(org,id);
alter table concordat.rule_changes add foreign key(org,maker) references concordat.profiles(org,id);
alter table concordat.rule_changes add foreign key(org,checker) references concordat.profiles(org,id);
alter table concordat.approvals add unique(org,id);
alter table concordat.aliases add foreign key(org,approval) references concordat.approvals(org,id);
revoke all on all functions in schema concordat from public,anon,authenticated;
