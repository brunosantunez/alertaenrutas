$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

docker compose config --quiet
if ($LASTEXITCODE -ne 0) {
    throw "Docker Compose configuration is invalid."
}

docker compose build migrate web
if ($LASTEXITCODE -ne 0) {
    throw "Docker image build failed."
}

docker compose up -d db
if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL service could not be started."
}

docker compose run --rm migrate
if ($LASTEXITCODE -ne 0) {
    throw "Database migration or seed failed. The web service was not recreated."
}

docker compose up -d --force-recreate --no-deps web
if ($LASTEXITCODE -ne 0) {
    throw "Web service could not be recreated."
}

docker compose ps
