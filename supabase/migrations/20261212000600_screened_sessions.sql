-- Only the password broker may admit a newly authenticated Auth session.
create table concordat.screened_sessions (
 session_id uuid primary key references auth.sessions(id) on delete cascade,
 profile_id uuid not null references concordat.profiles(id),
 checked_at timestamptz not null default clock_timestamp()
);
alter table concordat.screened_sessions enable row level security;
revoke all on concordat.screened_sessions from public,anon,authenticated;
