# -*- mode: python ; coding: utf-8 -*-
import sys
import os
from pathlib import Path

block_cipher = None

# ── face_recognition model data files (.dat) ──────────────────────────────────
try:
    import face_recognition_models
    fr_models_dir = Path(face_recognition_models.__file__).parent
    datas = [(str(fr_models_dir / "*.dat"), "face_recognition_models")]
except ImportError:
    datas = []

# ── Hidden imports for libraries with dynamic loading ─────────────────────────
hidden_imports = [
    # aiosqlite / SQLAlchemy SQLite async
    "aiosqlite",
    "sqlalchemy.dialects.sqlite",
    "sqlalchemy.dialects.sqlite.aiosqlite",
    # passlib / bcrypt
    "passlib.handlers.bcrypt",
    "bcrypt",
    # jose
    "jose",
    "jose.backends",
    "jose.backends.rsa_backend",
    "jose.backends.ecdsa_backend",
    "jose.backends.cryptography_backend",
    # pydantic / pydantic-settings
    "pydantic.deprecated.config",
    "pydantic_settings",
    "email_validator",
    # uvicorn internals
    "uvicorn.logging",
    "uvicorn.loops",
    "uvicorn.loops.auto",
    "uvicorn.loops.asyncio",
    "uvicorn.protocols",
    "uvicorn.protocols.http",
    "uvicorn.protocols.http.auto",
    "uvicorn.protocols.http.h11_impl",
    "uvicorn.protocols.http.httptools_impl",
    "uvicorn.protocols.websockets",
    "uvicorn.protocols.websockets.auto",
    "uvicorn.protocols.websockets.websockets_impl",
    "uvicorn.protocols.websockets.wsproto_impl",
    "uvicorn.lifespan",
    "uvicorn.lifespan.on",
    # scipy / scikit-learn Cython extensions
    "scipy.special._ufuncs_cxx",
    "scipy._lib.messagestream",
    "sklearn.utils._cython_blas",
    "sklearn.neighbors._partition_nodes",
    # numpy
    "numpy.core._methods",
    "numpy.lib.format",
]

# ── OpenCV shared libs (Windows only) ─────────────────────────────────────────
binaries = []
if sys.platform == "win32":
    try:
        import cv2
        cv2_dir = Path(cv2.__file__).parent
        for dll in cv2_dir.glob("*.dll"):
            binaries.append((str(dll), "."))
    except ImportError:
        pass

a = Analysis(
    ["start.py"],
    pathex=[str(Path(".").resolve())],
    binaries=binaries,
    datas=datas,
    hiddenimports=hidden_imports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[
        "tkinter", "matplotlib", "IPython", "jupyter",
        "PyQt5", "PyQt6", "wx", "gi",
    ],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="attendance_backend",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,  # UPX can corrupt dlib/numpy binaries
    console=True,
    disable_windowed_traceback=False,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=False,
    upx_exclude=[],
    name="attendance_backend",
)
