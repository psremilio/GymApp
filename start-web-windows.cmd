@echo off
setlocal

pushd "%~dp0" || (
  echo Konnte Projektpfad nicht oeffnen.
  exit /b 1
)

set PORT=8090
if not "%~1"=="" set PORT=%~1

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-web-windows.ps1" -Port %PORT%
set EXIT_CODE=%ERRORLEVEL%

popd
exit /b %EXIT_CODE%
