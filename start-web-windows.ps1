param(
  [int]$Port = 8090
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverScript = Join-Path $projectRoot "start-web-windows-server.ps1"
$windowTitle = "Gym App Server ($Port)"
$url = "http://localhost:$Port"

function Test-PortReady {
  param([string]$TargetUrl)
  if ([string]::IsNullOrWhiteSpace($TargetUrl)) {
    return $false
  }
  try {
    $response = Invoke-WebRequest -Uri $TargetUrl -UseBasicParsing -TimeoutSec 2
    return $response.StatusCode -eq 200
  } catch {
    return $false
  }
}

if (Test-PortReady -TargetUrl $url) {
  Start-Process $url
  Write-Host "Gym App laeuft bereits auf $url"
  exit 0
}

Start-Process powershell.exe -ArgumentList @(
  "-NoExit",
  "-NoProfile",
  "-ExecutionPolicy", "Bypass",
  "-File", $serverScript,
  "-Port", $Port
) -WindowStyle Normal -WorkingDirectory $projectRoot

for ($attempt = 0; $attempt -lt 60; $attempt++) {
  Start-Sleep -Seconds 1
  if (Test-PortReady -TargetUrl $url) {
    Start-Process $url
    Write-Host "Gym App gestartet: $url"
    exit 0
  }
}

Write-Error "Der Webserver wurde gestartet, hat aber innerhalb von 60 Sekunden nicht auf $url geantwortet."
