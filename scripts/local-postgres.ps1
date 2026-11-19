param(
  [Parameter(Mandatory = $true, Position = 0)]
  [ValidateSet("start", "stop", "status")]
  [string]$Action
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$dataDirectory = Join-Path $projectRoot ".local\postgres-data"
$logFile = Join-Path $projectRoot ".local\postgres.log"
$pgCtl = "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe"

if (-not (Test-Path -LiteralPath $pgCtl)) {
  throw "PostgreSQL 18 no está instalado en la ruta esperada."
}

if (-not (Test-Path -LiteralPath $dataDirectory)) {
  throw "La instancia local todavía no está inicializada en .local/postgres-data."
}

switch ($Action) {
  "start" {
    & $pgCtl -D $dataDirectory -l $logFile -o "-p 5433 -h localhost" start
  }
  "stop" {
    & $pgCtl -D $dataDirectory -m fast stop
  }
  "status" {
    & $pgCtl -D $dataDirectory status
  }
}

if ($LASTEXITCODE -ne 0) {
  exit $LASTEXITCODE
}
