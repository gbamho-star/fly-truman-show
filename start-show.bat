@echo off
title The Truman Fly Show
cd /d "%~dp0"
".venv\Scripts\python.exe" server\server.py --open
pause
