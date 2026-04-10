@echo off
setlocal

set PORT=8090
if not "%~1"=="" set PORT=%~1

wsl.exe -e bash -lc "pkill -f 'expo start --web --port %PORT%' || true" >nul 2>&1

for /f "tokens=5" %%a in ('netstat -ano ^| findstr :%PORT% ^| findstr LISTENING') do (
  taskkill /PID %%a /F >nul 2>&1
)

echo Port %PORT% wurde bereinigt, falls dort ein Expo-Web-Server lief.
exit /b 0
