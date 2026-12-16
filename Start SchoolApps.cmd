@echo off
cd /d "%~dp0"
if not exist node_modules call npm ci
start "" /b node server.js
timeout /t 1 /nobreak >nul
start "" http://127.0.0.1:3191/
echo Laat dit venster open tijdens het oefenen.
pause
