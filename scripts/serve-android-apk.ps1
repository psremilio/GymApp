param(
  [int]$Port = 8092
)

$ErrorActionPreference = 'Stop'

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$outputDir = Join-Path $projectRoot 'output'
$apkPath = Join-Path $outputDir 'gym-app-local-release.apk'

if (-not (Test-Path $apkPath)) {
  throw "APK not found at '$apkPath'. Run npm run build:android:apk first."
}

New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

$downloadsApk = Join-Path $env:USERPROFILE 'Downloads\gym-app-local-release.apk'
Copy-Item -Force -Path $apkPath -Destination $downloadsApk

$htmlPath = Join-Path $outputDir 'index.html'
$html = @"
<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Gym App APK</title>
  <style>
    body { margin: 0; font-family: Arial, sans-serif; background: #101418; color: #f5f0e8; padding: 28px; line-height: 1.45; }
    a { display: inline-block; margin-top: 18px; padding: 14px 18px; background: #ff5a52; color: #111; font-weight: 700; text-decoration: none; border-radius: 8px; }
    code { color: #d6c39d; }
  </style>
</head>
<body>
  <h1>Gym App APK</h1>
  <p>Diese Datei ist nur im selben WLAN erreichbar, solange der lokale Server auf dem PC laeuft.</p>
  <p>Wenn Android ein Update ablehnt, vorher in der App eine Datensicherung exportieren und die alte App deinstallieren.</p>
  <a href="./gym-app-local-release.apk" download>APK herunterladen</a>
</body>
</html>
"@
Set-Content -Path $htmlPath -Value $html -Encoding UTF8

$candidatePort = $Port
while (Get-NetTCPConnection -LocalPort $candidatePort -State Listen -ErrorAction SilentlyContinue) {
  $candidatePort += 1
}

$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCommand) {
  $pythonCommand = Get-Command py -ErrorAction SilentlyContinue
}
if (-not $pythonCommand) {
  throw 'Python was not found. Install Python or use USB install with npm run install:android:local.'
}

$existingPidPath = Join-Path $outputDir 'apk-server.pid'
if (Test-Path $existingPidPath) {
  $oldPid = Get-Content -Raw $existingPidPath
  if ($oldPid -match '^\d+$') {
    $oldProcess = Get-Process -Id ([int]$oldPid) -ErrorAction SilentlyContinue
    if ($oldProcess) {
      Write-Host "An APK server already appears to be running with PID $oldPid."
    }
  }
}

$arguments = if ($pythonCommand.Name -eq 'py.exe') {
  @('-3', '-m', 'http.server', $candidatePort, '--bind', '0.0.0.0')
} else {
  @('-m', 'http.server', $candidatePort, '--bind', '0.0.0.0')
}

$process = Start-Process -FilePath $pythonCommand.Source -ArgumentList $arguments -WorkingDirectory $outputDir -WindowStyle Hidden -PassThru
Set-Content -Path $existingPidPath -Value $process.Id -Encoding ASCII

Start-Sleep -Milliseconds 500

$defaultRoute = Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue |
  Sort-Object RouteMetric |
  Select-Object -First 1

$ipAddress = $null
if ($defaultRoute) {
  $ipAddress = Get-NetIPAddress -AddressFamily IPv4 -InterfaceIndex $defaultRoute.InterfaceIndex -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -ExpandProperty IPAddress -First 1
}

if (-not $ipAddress) {
  $ipAddress = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -ExpandProperty IPAddress -First 1
}

$localUrl = "http://localhost:$candidatePort/"
$lanUrl = if ($ipAddress) { "http://$($ipAddress):$candidatePort/" } else { $localUrl }
$urlPath = Join-Path $outputDir 'apk-download-url.txt'
Set-Content -Path $urlPath -Value $lanUrl -Encoding UTF8

Write-Host "APK copied to: $downloadsApk"
Write-Host "Local server PID: $($process.Id)"
Write-Host "PC URL: $localUrl"
Write-Host "Phone URL: $lanUrl"
Write-Host "Stop later with: Stop-Process -Id $($process.Id)"
