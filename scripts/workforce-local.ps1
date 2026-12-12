# Dot-source from a local development or verification shell.
[CmdletBinding()]
param([switch]$Start, [switch]$Frontend)
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$workforceDir = Join-Path $projectRoot 'artifacts-local/workforce'
if ($Start) {
    $migrationDir = Join-Path $workforceDir 'supabase/migrations'
    New-Item -ItemType Directory -Force -Path $migrationDir | Out-Null
    Copy-Item -LiteralPath (Join-Path $projectRoot 'supabase/config.toml') -Destination (Join-Path $workforceDir 'supabase/config.toml')
    Copy-Item -LiteralPath (Join-Path $projectRoot 'supabase/templates') -Destination (Join-Path $workforceDir 'supabase') -Recurse -Force
    foreach ($migration in (Get-ChildItem (Join-Path $projectRoot 'supabase/migrations/*.sql'))) {
        $dest = Join-Path $migrationDir $migration.Name
        if ($migration.Name -eq '20261211000400_api_health.sql') {
            '-- Hosted Render keepalive intentionally omitted in local development.' | Set-Content -LiteralPath $dest
        } else {
            Copy-Item -LiteralPath $migration.FullName -Destination $dest
        }
    }
    $startup = supabase start --workdir $workforceDir -x realtime,imgproxy,edge-runtime,studio,logflare,vector,supavisor 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'Isolated local Supabase startup failed. Check Docker and port availability.' }
}
$workforceConfig = supabase status --workdir $workforceDir -o json 2>$null | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or ([uri]$workforceConfig.API_URL).Host -notin '127.0.0.1','localhost' -or ([uri]$workforceConfig.DB_URL).Host -notin '127.0.0.1','localhost') {
    throw 'An isolated loopback Supabase project is required.'
}
if (-not $Frontend) {
$env:CONCORDAT_LOCAL_ONLY = '1'
$env:SUPABASE_URL = $workforceConfig.API_URL
$env:DATABASE_URL = $workforceConfig.DB_URL
$env:SUPABASE_PUBLISHABLE_KEY = $workforceConfig.ANON_KEY
$env:SUPABASE_SECRET_KEY = $workforceConfig.SERVICE_ROLE_KEY
$env:WORKFORCE_MAILPIT = $workforceConfig.MAILPIT_URL
$env:WORKFORCE_ORG_CODE = 'NIXA'
$env:WORKFORCE_CALLBACK = 'http://localhost:3000/auth/callback'
}
$env:NEXT_PUBLIC_SUPABASE_URL = $workforceConfig.API_URL
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = $workforceConfig.ANON_KEY
$env:NEXT_PUBLIC_API_BASE_URL = 'http://localhost:8000/api/v1'
Write-Host 'Local workforce environment is ready.'
