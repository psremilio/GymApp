param(
  [string]$ApkPath = '',
  [switch]$UninstallFirst
)

$ErrorActionPreference = 'Stop'

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$defaultApkPath = Join-Path $projectRoot 'output\gym-app-local-release.apk'
$resolvedApkPath = if ($ApkPath) { Resolve-Path $ApkPath } else { $defaultApkPath }

if (-not (Test-Path $resolvedApkPath)) {
  throw "APK not found at '$resolvedApkPath'. Run npm run build:android:apk first."
}

$jdkRoot = if ($env:JAVA_HOME) { $env:JAVA_HOME } else { Join-Path $env:USERPROFILE '.codex\local-tools\jdk-17' }
$sdkRoot = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$adbExe = Join-Path $sdkRoot 'platform-tools\adb.exe'

if (-not (Test-Path $adbExe)) {
  throw "adb was not found at '$adbExe'. Install Android platform-tools or set ANDROID_HOME."
}

$env:JAVA_HOME = $jdkRoot
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:Path = ((@(
  (Join-Path $jdkRoot 'bin'),
  (Join-Path $sdkRoot 'platform-tools')
) + ($env:Path -split ';')) | Where-Object { $_ } | Select-Object -Unique) -join ';'

$devicesOutput = & $adbExe devices
$deviceLines = $devicesOutput | Where-Object { $_ -match "`tdevice$" }

if (-not $deviceLines -or $deviceLines.Count -eq 0) {
  Write-Host 'No Android device is visible to adb.'
  Write-Host 'On the phone: enable Developer options, enable USB debugging, connect USB, then accept the RSA prompt.'
  Write-Host 'Then run: npm run install:android:local'
  exit 2
}

if ($UninstallFirst) {
  Write-Host 'Uninstalling com.psremilio.gymapp first. This deletes local app data unless you exported a backup.'
  & $adbExe uninstall com.psremilio.gymapp
}

Write-Host "Installing $resolvedApkPath ..."
$installOutput = & $adbExe install -r "$resolvedApkPath" 2>&1
$installExit = $LASTEXITCODE
$installOutput | ForEach-Object { Write-Host $_ }

if ($installExit -ne 0) {
  $joinedOutput = $installOutput -join "`n"
  if ($joinedOutput -match 'INSTALL_FAILED_UPDATE_INCOMPATIBLE|signatures do not match|INSTALL_FAILED_VERSION_DOWNGRADE') {
    Write-Host ''
    Write-Host 'Install failed because Android sees an existing app that cannot be updated by this APK.'
    Write-Host 'Most likely cause: the installed app was signed by EAS, while the local APK uses a local debug signing certificate.'
    Write-Host 'Export a Datensicherung from the app first if you need the data, then uninstall the old app and install again:'
    Write-Host '  adb uninstall com.psremilio.gymapp'
    Write-Host '  npm run install:android:local'
  }
  throw "adb install failed with exit code $installExit."
}

Write-Host 'APK installed successfully.'
