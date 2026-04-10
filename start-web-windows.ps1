param(
  [int]$Port = 8090
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$serverScript = Join-Path $projectRoot "start-web-windows-server.ps1"
$windowTitle = "Gym App Server ($Port)"

if ($projectRoot -notmatch '^\\\\wsl\.localhost\\(?<distro>[^\\]+)\\') {
  throw "Konnte die WSL-Distribution nicht aus '$projectRoot' ableiten."
}

$distro = $Matches.distro

function Get-WslUrl {
  param([int]$TargetPort)
  try {
    $ip = (wsl.exe -d $distro -e bash -lc "hostname -I | cut -d' ' -f1").Trim()
    if (-not [string]::IsNullOrWhiteSpace($ip)) {
      return "http://${ip}:$TargetPort"
    }
  } catch {
  }
  return $null
}

$preferredUrl = Get-WslUrl -TargetPort $Port
$fallbackUrl = "http://localhost:$Port"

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

if ((Test-PortReady -TargetUrl $preferredUrl) -or (Test-PortReady -TargetUrl $fallbackUrl)) {
  $readyUrl = if (Test-PortReady -TargetUrl $preferredUrl) { $preferredUrl } else { $fallbackUrl }
  Start-Process $readyUrl
  Write-Host "Gym App laeuft bereits auf $readyUrl"
  exit 0
}

Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-NoProfile",
  "-ExecutionPolicy", "Bypass",
  "-File", $serverScript,
  "-Port", $Port
) -WindowStyle Normal

for ($attempt = 0; $attempt -lt 60; $attempt++) {
  Start-Sleep -Seconds 1
  $preferredUrl = Get-WslUrl -TargetPort $Port
  if ((Test-PortReady -TargetUrl $preferredUrl) -or (Test-PortReady -TargetUrl $fallbackUrl)) {
    $readyUrl = if (Test-PortReady -TargetUrl $preferredUrl) { $preferredUrl } else { $fallbackUrl }
    Start-Process $readyUrl
    Write-Host "Gym App gestartet: $readyUrl"
    exit 0
  }
}

Write-Error "Der Webserver wurde gestartet, hat aber innerhalb von 60 Sekunden weder auf $preferredUrl noch auf $fallbackUrl geantwortet."
