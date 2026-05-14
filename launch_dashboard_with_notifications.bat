@echo off
cd /d "%~dp0"
start "Task Notification Server" cmd /k python notification_server.py
timeout /t 2 >nul
start "" "http://127.0.0.1:8765/To%%20do%%20list%%20update.html"
