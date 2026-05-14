@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Invoke-RestMethod -Uri 'http://127.0.0.1:8765/api/status' -TimeoutSec 5 | ConvertTo-Json; Write-Host ''; Write-Host 'Server is working.' -ForegroundColor Green } catch { Write-Host 'Server is not running. Open launch_dashboard_with_notifications.bat first.' -ForegroundColor Yellow }"
pause
