# Disposable project with pre-IAM fixture data. Uses only local Docker and Mailpit.
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$id = 'concordat-upgrade-' + [guid]::NewGuid().ToString('N').Substring(0,8)
$dir = Join-Path ([IO.Path]::GetTempPath()) $id
$dest = Join-Path $dir 'supabase/migrations'
New-Item -ItemType Directory -Path $dest -Force | Out-Null
$config = (Get-Content -Raw -LiteralPath (Join-Path $root 'supabase/config.toml')).Replace('concordat-workforce-demo',$id).Replace('5532','5632')
if (-not $config.Contains($id)) { throw 'Expected a unique disposable project ID' }
$config | Set-Content -LiteralPath (Join-Path $dir 'supabase/config.toml')
Copy-Item -LiteralPath (Join-Path $root 'supabase/templates') -Destination (Join-Path $dir 'supabase') -Recurse
Get-ChildItem (Join-Path $root 'supabase/migrations/*.sql') | Where-Object Name -ne '20261211000400_api_health.sql' | Copy-Item -Destination $dest
@"
insert into auth.users(id,email,raw_user_meta_data) values ('a0000000-0000-4000-8000-000000000001','legacy@fixture.example',
 '{"application":"concordat","employee_id":"LEG1","department":"Desk","requested_role":"administrator"}');
update concordat.profiles set role='administrator',status='APPROVED' where id='a0000000-0000-4000-8000-000000000001';
insert into concordat.events(org,actor,role,event) select org,id,role,'legacy.fixture' from concordat.profiles;
"@ | Set-Content -LiteralPath (Join-Path $dest '20261211999999_legacy_fixture.sql')
try {
    $log = supabase start --workdir $dir -x realtime,imgproxy,edge-runtime,studio,logflare,vector,supavisor 2>&1
    if ($LASTEXITCODE -ne 0) {
        $log | Select-String 'ERROR:|failed applying'
        throw 'Upgrade from legacy schema failed.'
    }
    $check = "select count(*) from concordat.events e join concordat.profiles p on p.id=e.actor join concordat.legacy_access l on l.id=p.id where e.event='legacy.fixture' and l.status='APPROVED' and p.status='QUARANTINED' and p.employee_directory_id is null"
    $count = docker exec "supabase_db_$id" psql -U postgres -Atc $check
    if ($LASTEXITCODE -ne 0 -or $count -ne '1') { throw 'Legacy actor or quarantine invariant failed.' }
    Write-Host 'PASS upgrade preserved the legacy Auth UUID, access snapshot and historical event, and denied legacy access.'
} finally {
    # Stop only this unique fixture project. No linked or shared database is touched.
    supabase stop --workdir $dir *> $null
}
