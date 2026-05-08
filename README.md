# Attendance App

A cross-platform desktop attendance management system that uses face recognition to automatically track check-ins and check-outs from IP camera feeds or photo uploads.

## Features

- **Automatic Face Recognition** — Identifies employees from camera streams using dlib-based face embeddings
- **Live Camera Monitoring** — Real-time WebSocket feed with face detection overlays
- **Attendance Logging** — Check-in/check-out tracking with timestamps, confidence scores, and late flags
- **People Management** — Employee profiles with face photo enrollment and department assignment
- **Reports & Analytics** — Daily summaries and department-level attendance analytics with charts
- **Face Clustering** — Groups similar faces to detect duplicate identities or unknown visitors
- **Manual Attendance** — Admin override for check-in/check-out entries
- **Camera Management** — Add and manage multiple IP camera streams
- **Database Backup/Restore** — One-click backup and restore via the desktop app

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Electron 30 |
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Backend | Python FastAPI + SQLite (async via aiosqlite) |
| Face Recognition | dlib via `face-recognition` + OpenCV |
| Auth | JWT + bcrypt |
| Charts | Recharts |
| Packaging | electron-builder + PyInstaller |

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.9+
- `cmake` and C++ build tools (required by dlib)

### Install Dependencies

```bash
npm install
cd frontend && npm install && cd ..
cd backend && pip install -r requirements.txt && cd ..
```

> **macOS/Linux note:** Installing `dlib` may require Xcode Command Line Tools (`xcode-select --install`) or `build-essential` on Linux.

### Run in Development Mode

```bash
npm run dev
```

This starts three services concurrently:
1. Python FastAPI backend on `http://localhost:8000`
2. Vite frontend dev server on `http://localhost:5173`
3. Electron desktop window

### Default Admin Credentials

| Field | Value |
|-------|-------|
| Email | `admin@attendance.local` |
| Password | `admin123` |

Change these immediately via Settings after first login.

## Project Structure

```
attendance-app/
├── backend/                 # Python FastAPI backend
│   ├── app/
│   │   ├── api/             # Route handlers
│   │   ├── core/            # Config, database, security
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   └── services/        # Business logic (face recognition, attendance)
│   ├── tests/               # Backend unit and integration tests
│   ├── requirements.txt
│   └── start.py             # PyInstaller entry point
├── frontend/                # React + TypeScript frontend
│   ├── src/
│   │   ├── api/             # Axios client
│   │   ├── components/      # Shared UI components
│   │   ├── context/         # React context (Auth)
│   │   └── pages/           # Page components
│   └── vite.config.ts
├── electron/
│   ├── main.js              # Electron main process
│   └── preload.js           # IPC security boundary
├── electron-builder.yml     # Distribution packaging config
└── package.json             # Root workspace scripts
```

## Building for Distribution

```bash
npm run dist:linux    # Linux (.AppImage + .deb)
npm run dist:mac      # macOS (.dmg, universal binary)
npm run dist:win      # Windows (NSIS installer)
```

See [docs/deployment.md](docs/deployment.md) for full build instructions.

## Documentation

- [Architecture Overview](docs/architecture.md)
- [API Reference](docs/api.md)
- [Development Guide](docs/development.md)
- [Deployment & Distribution](docs/deployment.md)

## License

MIT
