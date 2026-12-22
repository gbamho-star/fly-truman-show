@echo off
cd /d "%~dp0"
".venv\Scripts\python.exe" -m PyInstaller --noconfirm --onefile --console --name TrumanFlyShow --paths server --exclude-module pandas --exclude-module pyarrow --exclude-module tkinter --exclude-module matplotlib --exclude-module scipy --add-data "web;web" --add-data "brain-data/brain.npz;brain-data" --add-data "brain-data/labels.npz;brain-data" --add-data "CREDITS.md;." --add-data "licenses;licenses" server/server.py
