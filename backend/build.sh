#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "==> Installing build dependencies..."
pip install pyinstaller==6.8.0
pip install -r requirements.txt

echo "==> Running PyInstaller..."
pyinstaller --clean --noconfirm attendance.spec

BINARY="dist/attendance_backend/attendance_backend"
if [ ! -f "$BINARY" ]; then
  echo "ERROR: Binary not found after build: $BINARY"
  exit 1
fi

echo "==> Build complete"
echo "    Binary size: $(du -sh dist/attendance_backend/)"
