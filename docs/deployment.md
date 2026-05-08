# Deployment & Distribution

## Overview

The app is distributed as a self-contained desktop installer. The build process has two steps:

1. **Bundle the Python backend** with PyInstaller into a single directory.
2. **Package the Electron app** with electron-builder, embedding the bundled backend.

---

## Prerequisites

Install everything from the [Development Guide](development.md) plus:

| Tool | Purpose |
|------|---------|
| PyInstaller 6.8+ | Bundle Python backend |
| electron-builder 24+ | Package Electron app |

PyInstaller is listed in `backend/requirements.txt`. electron-builder is in the root `package.json`.

---

## Step 1: Build the Backend

### Linux / macOS

```bash
cd backend
source .venv/bin/activate
bash build.sh
```

### Windows

```cmd
cd backend
.venv\Scripts\activate
build.bat
```

Output is written to `backend/dist/attendance_backend/`. The entry point is `attendance_backend` (Linux/macOS) or `attendance_backend.exe` (Windows).

The PyInstaller spec (`backend/attendance.spec`) includes:
- All hidden imports required by `face_recognition`, OpenCV, and SQLAlchemy async drivers.
- dlib model data files (`.dat`).
- The `face_data/` directory structure.

---

## Step 2: Package with electron-builder

Build for a specific platform:

```bash
npm run dist:linux    # .AppImage + .deb
npm run dist:mac      # .dmg (universal binary: x64 + arm64)
npm run dist:win      # NSIS installer (.exe)
```

Outputs land in `dist/` at the project root.

### Cross-compilation

electron-builder can cross-compile for some targets, but PyInstaller **must run on the target OS** to produce a correct binary. The recommended approach is to build each platform's backend on a matching CI runner (GitHub Actions, etc.).

---

## electron-builder Configuration

Key settings in `electron-builder.yml`:

```yaml
appId: com.yourcompany.attendanceapp
productName: Attendance App

extraResources:
  - from: backend/dist/attendance_backend
    to: backend
    filter: ["**/*"]

mac:
  target: [dmg]
  arch: [x64, arm64]

win:
  target: [nsis]
  arch: [x64]

linux:
  target: [AppImage, deb]
  arch: [x64]
```

The `extraResources` entry copies the PyInstaller output into the packaged app at `resources/backend/`.

---

## Environment Variables for Production

Override defaults via environment variables before building, or ship a `.env` file next to the backend executable:

| Variable | Recommended value |
|----------|-----------------|
| `SECRET_KEY` | A random 32+ character string |
| `ADMIN_EMAIL` | Your organisation's admin email |
| `ADMIN_PASSWORD` | A strong password |
| `RECOGNITION_THRESHOLD` | `0.55` (tune for your camera conditions) |

The `ELECTRON_USER_DATA` variable is set automatically by the Electron main process; the backend uses it to place the SQLite database in the OS-standard app data directory (`~/Library/Application Support/…` on macOS, `%APPDATA%\…` on Windows, `~/.config/…` on Linux).

---

## Data Storage Locations

| OS | Database & face data |
|----|---------------------|
| macOS | `~/Library/Application Support/Attendance App/` |
| Windows | `%APPDATA%\Attendance App\` |
| Linux | `~/.config/Attendance App/` |

---

## Updating the App

1. Users download and install the new version normally.
2. The database is not touched during installation — it lives in the app data directory.
3. On first launch, the backend runs `create_all` which applies any new table columns non-destructively.

For breaking schema changes, ship a migration script and document it in the release notes.

---

## CI/CD Recommendations

A typical GitHub Actions workflow:

```yaml
jobs:
  build-linux:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.11" }
      - run: pip install -r backend/requirements.txt
      - run: cd backend && bash build.sh
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: npm ci && cd frontend && npm ci
      - run: npm run dist:linux
      - uses: actions/upload-artifact@v4
        with:
          name: linux-dist
          path: dist/*.AppImage

  build-win:
    runs-on: windows-latest
    # same pattern with build.bat and dist:win

  build-mac:
    runs-on: macos-latest
    # same pattern with dist:mac
```
