# Development Guide

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Node.js | 18+ | Use `nvm` or `fnm` for version management |
| Python | 3.9–3.12 | 3.11 recommended for best dlib compatibility |
| pip | latest | `pip install --upgrade pip` |
| cmake | any | Required to compile dlib |

**Linux:**
```bash
sudo apt install cmake build-essential python3-dev
```

**macOS:**
```bash
xcode-select --install
brew install cmake
```

**Windows:**
Install Visual Studio Build Tools (C++ workload) and cmake.

---

## Initial Setup

```bash
# 1. Install Node dependencies (root + frontend)
npm install
cd frontend && npm install && cd ..

# 2. Create and activate a Python virtual environment
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install Python dependencies
pip install -r requirements.txt

# Return to project root
cd ..
```

> dlib compilation can take several minutes on first install. Pre-compiled wheels are available for common platforms; pip will use them automatically when available.

---

## Running in Development

```bash
npm run dev
```

This uses `concurrently` to start three processes in parallel:

| Process | Script | URL |
|---------|--------|-----|
| FastAPI backend | `npm run dev:backend` | `http://localhost:8000` |
| Vite frontend | `npm run dev:frontend` | `http://localhost:5173` |
| Electron | `npm run dev:electron` | Desktop window |

The Vite dev server proxies `/api/*` requests to the backend, so you can also open `http://localhost:5173` in a browser for frontend-only development.

### Running services individually

```bash
npm run dev:backend    # Python backend only
npm run dev:frontend   # Frontend only (browser)
```

---

## Backend Development

### Configuration

All settings live in `backend/app/core/config.py` as Pydantic `Settings`. Override any value with an environment variable:

```bash
RECOGNITION_THRESHOLD=0.6 \
ADMIN_EMAIL=dev@local \
ADMIN_PASSWORD=devpass \
npm run dev:backend
```

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite+aiosqlite:///./attendance.db` | SQLite path |
| `SECRET_KEY` | `change-me-in-production` | JWT signing key |
| `RECOGNITION_THRESHOLD` | `0.55` | Face match distance (lower = stricter) |
| `ADMIN_EMAIL` | `admin@attendance.local` | Bootstrap admin email |
| `ADMIN_PASSWORD` | `admin123` | Bootstrap admin password |
| `FACE_DATA_DIR` | `./face_data` | Directory for face photos and embeddings |
| `BACKEND_PORT` | `8000` | Server port |

### Database

The database is auto-created and migrated on startup via SQLAlchemy's `create_all`. There are no manual migration steps for development.

To reset the database:

```bash
rm backend/attendance.db backend/face_data -rf
```

### Adding a new API endpoint

1. Create or edit a router in `backend/app/api/`.
2. Add the router to `backend/app/main.py` with `app.include_router(...)`.
3. Add a Pydantic schema in `backend/app/schemas/` for request/response.
4. Add business logic in `backend/app/services/` if non-trivial.

### Running Tests

```bash
cd backend
source .venv/bin/activate
pytest                          # all tests
pytest tests/unit/              # unit tests only
pytest tests/integration/       # integration tests only
pytest -v --tb=short            # verbose with short tracebacks
```

Tests use an in-memory SQLite database and `httpx.AsyncClient` to avoid starting a real server.

---

## Frontend Development

### Key directories

| Path | Purpose |
|------|---------|
| `src/pages/` | One file per route/page |
| `src/components/` | Reusable components (Layout, Modal, Badge, etc.) |
| `src/api/client.ts` | Axios instance with auth interceptors |
| `src/context/AuthContext.tsx` | JWT state management |

### Adding a new page

1. Create `src/pages/MyPage.tsx`.
2. Add a `<Route>` inside `ProtectedRoute` in `src/App.tsx`.
3. Add a nav link in `src/components/Layout.tsx`.

### Tailwind CSS

The project uses Tailwind v3. Add utility classes directly in JSX. Custom theme values are in `frontend/tailwind.config.js`.

### Environment variables

Vite exposes `VITE_*` variables from `.env` files:

```bash
# frontend/.env.local (git-ignored)
VITE_API_BASE_URL=http://localhost:8000
```

---

## Electron Development

`electron/main.js` runs in the Node.js main process. Changes to it require restarting the Electron process (`Ctrl+C` then `npm run dev` again — hot reload does not apply to `main.js`).

`electron/preload.js` runs in an isolated context before the renderer loads. It uses `contextBridge.exposeInMainWorld` to expose IPC helpers to the frontend as `window.electronAPI`.

### Adding an IPC handler

1. In `electron/main.js`, add an `ipcMain.handle('my-channel', async (event, ...args) => { ... })`.
2. In `electron/preload.js`, expose it: `myAction: (...args) => ipcRenderer.invoke('my-channel', ...args)`.
3. In the frontend, call `window.electronAPI.myAction(...)`.

---

## Code Style

- **Python** — PEP 8, type hints on all function signatures, async functions throughout.
- **TypeScript** — Strict mode enabled. Prefer `interface` over `type` for object shapes.
- **No comments for obvious code.** Add a comment only when the *why* is non-obvious.
- **No premature abstraction.** Three similar lines is better than a helper used twice.

---

## Common Issues

**`dlib` build fails on install**

Ensure `cmake` and a C++ compiler are installed. On Linux, also install `libopenblas-dev` and `liblapack-dev`:

```bash
sudo apt install libopenblas-dev liblapack-dev
```

**Backend port already in use**

```bash
lsof -i :8000          # find the process
kill -9 <PID>
```

Or change `BACKEND_PORT` in the environment.

**Frontend can't reach the backend**

In browser-only dev mode, verify the Vite proxy in `frontend/vite.config.ts` targets the correct backend port. The proxy only applies to paths starting with `/api`.

**Face recognition slow or not detecting faces**

Lower `RECOGNITION_THRESHOLD` (e.g., `0.5`) for stricter but faster matching (fewer candidates). Ensure the enrolled photo is well-lit and frontal.
