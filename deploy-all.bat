@echo off
title Deploy to GitHub & Google Apps Script
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0deploy-all.ps1"
echo.
pause
