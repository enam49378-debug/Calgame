@echo off
rem Abre CalFight Studio (el editor de mapa) en tu navegador. Guarda directo en config\mapa.json.
cd /d "%~dp0"
start "" http://127.0.0.1:8767/editor.html
python tools\dev-server.py
pause
