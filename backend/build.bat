@echo off
setlocal
cd /d "%~dp0"

echo ==> Installing build dependencies...
pip install pyinstaller==6.8.0
pip install -r requirements.txt

echo ==> Running PyInstaller...
pyinstaller --clean --noconfirm attendance.spec

if not exist "dist\attendance_backend\attendance_backend.exe" (
    echo ERROR: Binary not found after build
    exit /b 1
)

echo ==> Build complete: dist\attendance_backend\
