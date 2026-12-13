param(
  [int]$Port = 8090
)

$ErrorActionPreference = "Stop"
$Host.UI.RawUI.WindowTitle = "Gym App Server ($Port)"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

if (-not (Test-Path (Join-Path $projectRoot "package.json"))) {
  throw "package.json wurde nicht in '$projectRoot' gefunden."
}

npx expo start --web --port $Port --clear
