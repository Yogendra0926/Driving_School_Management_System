# Start the dedicated development instance on Windows. Does not manage services.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$server = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe"
if (!(Test-Path $server)) { throw "Install MySQL Server 8.0 first" }
if (!(Test-Path .env)) { py -3.11 configure.py --portable }
if (!(Select-String -Path .env -Pattern '127.0.0.1:3368/drivora_demo')) { throw "Expected portable development configuration on port 3368" }
$base = Join-Path $PSScriptRoot ".local"
$data = Join-Path $base "data"
if (!(Test-Path $base)) { New-Item -ItemType Directory -Path $base | Out-Null }
$argsList = @("--no-defaults","--datadir=$data","--bind-address=127.0.0.1","--mysqlx=OFF","--port=3368","--console")
if (!(Test-Path $data)) {
    $pass = ((Get-Content .env | Where-Object { $_ -match '^MYSQL_PASSWORD=' }) -split '=')[1]
    if ($pass -notmatch '^[a-f0-9]{48}$') { throw "Use configure.py --portable to generate MYSQL_PASSWORD" }
    $root = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
    $init = Join-Path $base "bootstrap.sql"
    @"
ALTER USER 'root'@'localhost' IDENTIFIED BY '$root';
CREATE DATABASE drivora_demo CHARACTER SET utf8mb4;
CREATE DATABASE drivora_test CHARACTER SET utf8mb4;
CREATE USER 'drivora'@'localhost' IDENTIFIED BY '$pass';
GRANT ALL ON drivora_demo.* TO 'drivora'@'localhost';
GRANT ALL ON drivora_test.* TO 'drivora'@'localhost';
"@ | Set-Content -Encoding ascii -Path $init
    & $server --no-defaults --initialize-insecure "--datadir=$data" --console
    if ($LASTEXITCODE) { throw "Could not initialize isolated MySQL" }
    $argsList += "--init-file=$init"
}
& $server @argsList

