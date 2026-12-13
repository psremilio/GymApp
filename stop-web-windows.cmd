@echo off
setlocal

set PORT=8090
if not "%~1"=="" set PORT=%~1

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop-web-windows.ps1" -Port %PORT%

echo Port %PORT% wurde bereinigt, falls dort ein Expo-Web-Server lief.
exit /b 0
