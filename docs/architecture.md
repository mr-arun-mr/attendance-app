# Architecture Overview

## High-Level Design

The app is a three-tier desktop application packaged as a single Electron binary:

```
┌─────────────────────────────────────────────┐
│                 Electron Shell               │
│  ┌─────────────────┐  ┌───────────────────┐ │
│  │  React Frontend  │  │  Python Backend   │ │
│  │  (Vite + TS)    │◄─►│  (FastAPI + dlib) │ │
│  │  port :5173/    │  │  port :8000       │ │
│  │  dist (prod)    │  │  subprocess       │ │
│  └─────────────────┘  └───────────────────┘ │
│           │                    │             │
│     Electron IPC        SQLite Database      │
│           │            + Face Embeddings     │
└─────────────────────────────────────────────┘
```

In development, Vite serves the frontend on `:5173` with a proxy to `:8000`. In production, Electron loads the compiled frontend directly from disk and spawns the bundled PyInstaller executable.

## Backend Architecture

### Layers

```
HTTP Request
    │
    ▼
FastAPI Router (app/api/)
    │   Input validation via Pydantic schemas
    ▼
Service Layer (app/services/)
    │   Business logic, face recognition, clustering
    ▼
Database Layer (app/core/database.py)
    │   Async SQLAlchemy sessions
    ▼
SQLite (WAL mode)
```

### Key Design Decisions

**Lazy face_recognition import** (`app/services/face_service.py`)
The `face_recognition` (dlib) library is imported only on first use. This lets the app start and serve non-vision endpoints even if dlib is unavailable (e.g., CI environments).

**Async everywhere**
FastAPI with `asyncio`, `aiosqlite`, and `aiofiles` keeps all I/O non-blocking. SQLAlchemy uses its async session interface throughout.

**SQLite with WAL mode**
Optimised for one-writer / many-readers workloads. WAL mode enables concurrent reads during writes, which matters for live camera streams writing logs while the dashboard reads them.

### Database Models

| Model | Purpose |
|-------|---------|
| `User` | Employee with name, email, employee_id, department, photo |
| `Department` | Organisational unit |
| `AttendanceLog` | Check-in/out record per user per day |
| `FaceEmbedding` | 128-float dlib face vector for a user |
| `Camera` | IP camera stream URL and metadata |
| `FaceCluster` | Group of similar face captures |
| `UnknownFaceCapture` | Face detected but not matched to any user |

### Face Recognition Pipeline

1. **Enrolment** — Admin uploads a photo for a user. `FaceService.add_face_embedding()` calls dlib to compute a 128-dimensional embedding and stores it in `face_embeddings`.
2. **Recognition** — Each video frame (or uploaded image) is processed by `FaceService.recognize_faces()`:
   - Detect face locations (HOG or CNN)
   - Compute embeddings for detected faces
   - Compare against stored embeddings using L2 distance
   - Match if distance < `RECOGNITION_THRESHOLD` (default `0.55`)
3. **Attendance marking** — `AttendanceService.mark_attendance()` creates or updates an `AttendanceLog` for today, setting `check_in` on first recognition and `check_out` on subsequent ones.
4. **Clustering** — `ClusterService` uses scikit-learn to group unrecognised face captures by embedding similarity, surfaced in the Clusters page.

## Frontend Architecture

### Routing

```
App.tsx
├── /login             LoginPage (public)
└── ProtectedRoute (requires JWT)
    ├── /              Dashboard
    ├── /live          LiveMonitor
    ├── /people        PeoplePage
    ├── /attendance    AttendanceLogs
    ├── /reports       Reports
    ├── /clusters      Clusters
    └── /settings      Settings
```

### Auth Flow

1. `LoginPage` POSTs credentials to `/auth/token`.
2. Backend returns a JWT.
3. `AuthContext` stores the token in `localStorage` and injects it via an Axios request interceptor.
4. A response interceptor catches `401` responses and redirects to `/login`.

### Backend URL Resolution

`src/api/client.ts` resolves the backend base URL at runtime:
- **Electron** — calls `window.electronAPI.getBackendUrl()` via preload IPC to get the dynamically assigned port.
- **Browser dev** — falls back to Vite's proxy (`/api` → `http://localhost:8000`).

## Electron Integration

`electron/main.js` responsibilities:
- Finds a free port and spawns the bundled backend executable.
- Waits for the backend health check (`/health`) before loading the frontend.
- Sets a dynamic `Content-Security-Policy` header allowing `connect-src` to the chosen localhost port.
- Exposes IPC handlers for: `get-backend-url`, `get-app-version`, `backup-database`, `restore-database`.
- Gracefully kills the backend subprocess on window close.

`electron/preload.js` exposes a minimal `window.electronAPI` surface using `contextBridge`, keeping the renderer isolated from Node.js APIs.
