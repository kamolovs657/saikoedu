@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv
  if errorlevel 1 goto fail
)
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r backend\requirements.txt
if errorlevel 1 goto fail
set "HTTPS=0"
set "OPEN_BROWSER=1"
".venv\Scripts\python.exe" backend\local_start.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo Xatolik. Python 3.12 va internet ulanishini tekshiring.
pause
exit /b 1
