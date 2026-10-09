param(
    [Parameter(Mandatory = $true)][string]$Destination
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$target = [System.IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $target) {
    throw "Backup destination already exists: $target. Choose a new directory."
}

Push-Location (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot ".."))
try {
    $running = @(docker compose ps --status running --services)
    if ($LASTEXITCODE -ne 0 -or $running -notcontains "db" -or $running -notcontains "web") {
        throw "Both db and web must be running before a local backup. Check 'docker compose ps'."
    }

    New-Item -ItemType Directory -Path $target -Force | Out-Null
    $remoteDump = "/tmp/alerta-" + [guid]::NewGuid().ToString("N") + ".dump"
    docker compose stop web
    if ($LASTEXITCODE -ne 0) { throw "Could not stop web for a consistent database and photo backup." }
    try {
        docker compose exec -T db pg_dump -U alerta -d alerta_en_rutas -Fc -f $remoteDump
        if ($LASTEXITCODE -ne 0) { throw "PostgreSQL dump failed; backup is incomplete at $target." }
        docker compose cp "db:$remoteDump" (Join-Path $target "database.dump")
        if ($LASTEXITCODE -ne 0) { throw "Could not copy the database dump into $target." }
        docker compose cp web:/workspace/uploads (Join-Path $target "photos")
        if ($LASTEXITCODE -ne 0) { throw "Could not copy incident photos into $target." }
    }
    finally {
        docker compose exec -T db rm -f $remoteDump
        docker compose start web
        if ($LASTEXITCODE -ne 0) { throw "Backup ended, but web did not restart. Run 'docker compose start web'." }
    }

    $files = Get-ChildItem -LiteralPath $target -File -Recurse | ForEach-Object {
        [pscustomobject]@{
            path = [System.IO.Path]::GetRelativePath($target, $_.FullName).Replace("\", "/")
            sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
        }
    }
    $files | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $target "manifest.json") -Encoding utf8
    Write-Output "Backup completed: $target"
}
finally {
    Pop-Location
}
