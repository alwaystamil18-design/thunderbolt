# Restore PostgreSQL database from a SQL dump
param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [string]$DatabaseUrl = $env:DATABASE_URL
)

if (-not (Test-Path $BackupFile)) {
  Write-Error "Backup file not found: $BackupFile"
  exit 1
}

if (-not $DatabaseUrl) {
  Write-Error "DATABASE_URL is not set. Pass -DatabaseUrl or set `$env:DATABASE_URL."
  exit 1
}

psql --dbname="$DatabaseUrl" --file="$BackupFile"
if ($LASTEXITCODE -ne 0) {
  Write-Error "psql restore failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

Write-Host "Restore completed from $BackupFile"
