$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
if (!(Test-Path .venv)) { py -3.11 -m venv .venv }
$python = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (!(Test-Path frontend/node_modules/next/dist/bin/next)) {
    Push-Location frontend
    npm.cmd ci
    if ($LASTEXITCODE) { throw "Frontend dependency installation failed" }
    Pop-Location
}
Set-Location backend
& $python -m pip install -q -r requirements.lock
if ($LASTEXITCODE) { throw "Dependency installation failed" }
& $python -m alembic upgrade head
if ($LASTEXITCODE) { throw "Database migration failed. Check DATABASE_URL and the database connection." }
& $python seed.py
if ($LASTEXITCODE) { throw "Database setup failed" }
& $python -m uvicorn main:app --port 8000

