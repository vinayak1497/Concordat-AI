create table concordat.document_links(parent_id uuid references concordat.documents,child_id uuid references concordat.documents,primary key(parent_id,child_id),check(parent_id<>child_id));
alter table concordat.document_links enable row level security;
revoke all on concordat.document_links from public,anon,authenticated;

