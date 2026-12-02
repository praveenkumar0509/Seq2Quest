@echo off
title SEQ2QUEST Launcher
cd /d "%~dp0"

netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
    echo SEQ2QUEST server is already running on port 5173.
    start "" "http://localhost:5173/"
    exit /b 0
)

echo Starting SEQ2QUEST Neural Sequence Laboratory...
start "SEQ2QUEST Server" cmd /k npm.cmd run dev -- --port 5173

echo Waiting for Vite server to initialize...
timeout /t 3 /nobreak >nul

start "" "http://localhost:5173/"
exit /b 0
