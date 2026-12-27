$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$python = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (!(Test-Path $python)) {
    throw "Virtual environment not found at .venv. Run run.ps1 once to initialize."
}
if (!(Test-Path "frontend\node_modules\next\dist\bin\next")) {
    throw "Frontend dependencies not found. Run 'cd frontend; npm ci' first."
}

# Check occupied ports safely
foreach ($port in @(8000, 3000)) {
    $listening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($listening) {
        $pids = ($listening | Select-Object -ExpandProperty OwningProcess -Unique) -join ", "
        Write-Warning "Port $port is already in use by PID(s): $pids. Stop the existing process or free the port before starting."
        exit 1
    }
}

# Reuse valid production frontend build; build only if missing or source is newer
$buildIdPath = Join-Path $PSScriptRoot "frontend\.next\BUILD_ID"
$needsBuild = $true
if (Test-Path $buildIdPath) {
    $buildTime = (Get-Item $buildIdPath).LastWriteTimeUtc
    $newerSrc = Get-ChildItem (Join-Path $PSScriptRoot "frontend\src") -Recurse -File |
        Where-Object { $_.LastWriteTimeUtc -gt $buildTime } |
        Select-Object -First 1
    if (-not $newerSrc) {
        $needsBuild = $false
    }
}

if ($needsBuild) {
    Write-Host "Building production Next.js frontend..." -ForegroundColor Cyan
    Push-Location (Join-Path $PSScriptRoot "frontend")
    npm.cmd run build
    if ($LASTEXITCODE) { Pop-Location; throw "Frontend production build failed" }
    Pop-Location
} else {
    Write-Host "Reusing existing production Next.js build." -ForegroundColor Green
}

Write-Host "Starting FastAPI backend (production mode, no reload) on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$backendProc = Start-Process -FilePath $python `
    -ArgumentList "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000", "--log-level", "warning" `
    -WorkingDirectory (Join-Path $PSScriptRoot "backend") `
    -PassThru -NoNewWindow

Write-Host "Starting Next.js production server on http://127.0.0.1:3000 ..." -ForegroundColor Cyan
$frontendProc = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run", "start" `
    -WorkingDirectory (Join-Path $PSScriptRoot "frontend") `
    -PassThru -NoNewWindow

# Wait for readiness
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    try {
        $b = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/health" -UseBasicParsing -TimeoutSec 2
        $f = Invoke-WebRequest -Uri "http://127.0.0.1:3000" -UseBasicParsing -TimeoutSec 2
        if ($b.StatusCode -eq 200 -and $f.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {}
}

if ($ready) {
    Write-Host "Drivora is ready! Frontend: http://localhost:3000 | Backend: http://127.0.0.1:8000" -ForegroundColor Green
} else {
    Write-Warning "Servers started but readiness check timed out."
}

try {
    Wait-Process -Id $backendProc.Id, $frontendProc.Id
} finally {
    if ($backendProc -and !$backendProc.HasExited) { Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue }
    if ($frontendProc -and !$frontendProc.HasExited) { Stop-Process -Id $frontendProc.Id -Force -ErrorAction SilentlyContinue }
}
