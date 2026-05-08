"""
Entry point for the PyInstaller-bundled attendance backend.
Electron's main process sets BACKEND_PORT and BACKEND_HOST before spawning.
"""
import os
import sys
import pathlib

# When frozen by PyInstaller, add the bundle dir to sys.path so 'app' is importable
if getattr(sys, "frozen", False):
    bundle_dir = pathlib.Path(sys._MEIPASS)  # type: ignore[attr-defined]
    sys.path.insert(0, str(bundle_dir))

import uvicorn  # noqa: E402 — import after sys.path fix

host = os.environ.get("BACKEND_HOST", "127.0.0.1")
port = int(os.environ.get("BACKEND_PORT", "8000"))

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=host,
        port=port,
        log_level="info",
        reload=False,
        workers=1,
    )
