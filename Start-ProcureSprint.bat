@echo off
title ProcureSprint Server Launcher
set "PATH=C:\Users\Dell\nodejs;%PATH%"

echo Starting XAMPP MySQL (if not already running)...

netstat -ano | findstr ":3306 " >nul
if errorlevel 1 (
  start "ProcureSprint MySQL" /min D:\xampp\mysql\bin\mysqld.exe --defaults-file=D:\xampp\mysql\bin\my.ini --standalone
  timeout /t 3 /nobreak >nul
)

echo Starting ProcureSprint Backend API on port 5000...
netstat -ano | findstr ":5000 " >nul
if errorlevel 1 (
  start "ProcureSprint Backend (5000)" /min cmd /k "cd /d d:\xampp\htdocs\ProcureSpirint\backend && node src/server.js"
  timeout /t 3 /nobreak >nul
)

echo Starting ProcureSprint Frontend on port 5173...
netstat -ano | findstr ":5173 " >nul
if errorlevel 1 (
  start "ProcureSprint Frontend (5173)" /min cmd /k "cd /d d:\xampp\htdocs\ProcureSpirint\frontend && npm.cmd run dev -- --host localhost --port 5173"
  timeout /t 3 /nobreak >nul
)

echo.
echo ProcureSprint is running!
echo Portal Login: http://localhost:5173/login
echo Admin Login:  http://localhost:5173/admin/login
echo Fallback URL: http://localhost:5000/login
start "" http://localhost:5173/l
