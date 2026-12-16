@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 24 or newer is required. Download it from https://nodejs.org/
  pause
  exit /b 1
)
start "" "http://127.0.0.1:3000"
node --env-file-if-exists=.env start.mjs
pause
