# Backup PostgreSQL database using pg_dump
param(
  [string]$OutDir = "backups",
  [string]$DatabaseUrl = $env:DATABASE_URL
)

if (-not $DatabaseUrl) {
  Write-Error "DATABASE_URL is not set. Pass -DatabaseUrl or set `$env:DATABASE_URL."
  exit 1
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $OutDir "college_erp_$timestamp.sql"

pg_dump --no-owner --no-privileges --dbname="$DatabaseUrl" --file="$outFile"
if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_dump failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

Write-Host "Backup saved to $outFile"
