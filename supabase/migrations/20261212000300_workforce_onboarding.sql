alter table concordat.profiles add column invitation_accepted_at timestamptz;
alter table concordat.provisioning_jobs add column recovery_started boolean not null default false;
alter table concordat.security_events add column correlation_id uuid;
-- Uploaded object names are generated from tenant, SHA-256 and the validated extension.
alter table concordat.documents add constraint tenant_object_path check(
 split_part(path,'/',1)=org::text and path ~ '^[0-9a-f-]+/[a-f0-9]{64}\.[A-Za-z0-9]+$'
);
alter table concordat.employee_directory add constraint hr_attribute_lengths check(
 length(department) between 1 and 120 and length(designation) between 1 and 120
);
create index security_timeline on concordat.security_events(org,id desc);
create index iam_job_sweep on concordat.provisioning_jobs(updated_at) where state in ('queued','sending');
