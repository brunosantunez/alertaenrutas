param(
    [Parameter(Mandatory = $true)][string]$BackupDirectory,
    [Parameter(Mandatory = $true)][string]$ProjectName,
    [switch]$ConfirmReplace
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

if (-not $ConfirmReplace) { throw "Specify -ConfirmReplace to replace the local database and photos." }
$source = (Resolve-Path -LiteralPath $BackupDirectory).Path
$dump = Join-Path $source "database.dump"
$photos = Join-Path $source "photos"
$manifest = Join-Path $source "manifest.json"
if (-not (Test-Path -LiteralPath $dump -PathType Leaf) -or -not (Test-Path -LiteralPath $photos -PathType Container) -or -not (Test-Path -LiteralPath $manifest -PathType Leaf)) {
    throw "Backup must contain database.dump, photos/ and manifest.json: $source"
}

$entries = @(Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json)
foreach ($entry in $entries) {
    $file = [System.IO.Path]::GetFullPath((Join-Path $source $entry.path))
    if (-not $file.StartsWith($source + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
        throw "Backup manifest references a missing or external file: $($entry.path)"
    }
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $entry.sha256) {
        throw "Backup checksum mismatch: $($entry.path)"
    }
}

Push-Location (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot ".."))
try {
    $configuration = docker compose config --format json | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or $configuration.name -ne $ProjectName) {
        throw "Compose project name differs from '$ProjectName'. Run 'docker compose config --format json' and specify the exact project name."
    }
    $running = @(docker compose ps --status running --services)
    if ($LASTEXITCODE -ne 0 -or $running -notcontains "db" -or $running -notcontains "web") {
        throw "Both db and web must be running before restore. Check 'docker compose ps'."
    }

    $safetyCopy = Join-Path (Split-Path -Parent $source) ("before-restore-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
    & (Join-Path $PSScriptRoot "backup-local.ps1") -Destination $safetyCopy
    if ($LASTEXITCODE -ne 0) { throw "Safety backup failed. Existing data was not replaced." }

    docker compose stop web
    if ($LASTEXITCODE -ne 0) { throw "Could not stop web; existing data was not replaced." }
    $remoteDump = "/tmp/alerta-restore-" + [guid]::NewGuid().ToString("N") + ".dump"
    docker compose cp $dump "db:$remoteDump"
    if ($LASTEXITCODE -ne 0) { throw "Could not copy database dump to db. Web remains stopped." }
    try {
        docker compose exec -T db pg_restore -U alerta -d alerta_en_rutas --clean --if-exists --no-owner --single-transaction $remoteDump
        if ($LASTEXITCODE -ne 0) { throw "Database restore failed. Web remains stopped; safety backup: $safetyCopy" }
    }
    finally {
        docker compose exec -T db rm -f $remoteDump
    }

    docker compose run --rm --no-deps --entrypoint sh web -c 'find /workspace/uploads -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +'
    if ($LASTEXITCODE -ne 0) { throw "Could not clear the photo volume. Web remains stopped; safety backup: $safetyCopy" }
    docker compose cp "$photos/." web:/workspace/uploads
    if ($LASTEXITCODE -ne 0) { throw "Could not restore photos. Web remains stopped; safety backup: $safetyCopy" }
    docker compose start web
    if ($LASTEXITCODE -ne 0) { throw "Data restored, but web did not restart. Run 'docker compose start web'." }
    Write-Output "Restore completed. Previous data was saved at $safetyCopy"
}
finally {
    Pop-Location
}
