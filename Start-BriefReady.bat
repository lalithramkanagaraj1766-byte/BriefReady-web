@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required.
  echo Install Node.js from https://nodejs.org/ and reopen this file.
  pause
  exit /b 1
)
node server.mjs
if errorlevel 1 (
  echo BriefReady stopped because the server returned an error.
  pause
)
endlocal
