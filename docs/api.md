# API Reference

All endpoints are served by the FastAPI backend on `http://localhost:8000` (port may vary in the desktop app — use `window.electronAPI.getBackendUrl()` to resolve it).

Protected endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <token>
```

---

## Authentication

### `POST /auth/token`

Obtain a JWT access token.

**Request body** (`application/x-www-form-urlencoded`):

| Field | Type | Description |
|-------|------|-------------|
| `username` | string | User email address |
| `password` | string | User password |

**Response:**

```json
{
  "access_token": "eyJ...",
  "token_type": "bearer"
}
```

---

## Users

### `GET /users/`

List all users. **Admin only.**

### `POST /users/`

Create a user. **Admin only.**

**Request body (JSON):**

```json
{
  "email": "alice@example.com",
  "full_name": "Alice Smith",
  "employee_id": "EMP001",
  "password": "secret",
  "department_id": 1,
  "is_admin": false
}
```

### `GET /users/{user_id}`

Get a single user by ID.

### `PUT /users/{user_id}`

Update a user. **Admin only.**

### `DELETE /users/{user_id}`

Delete a user and all associated face embeddings and attendance logs. **Admin only.**

### `GET /users/departments/`

List all departments.

### `POST /users/departments/`

Create a department. **Admin only.**

---

## Faces

### `POST /faces/{user_id}/upload`

Upload a face photo for a user. Triggers embedding extraction.

**Request:** `multipart/form-data` with a `file` field (JPEG or PNG).

**Response:**

```json
{
  "message": "Face enrolled successfully",
  "embedding_count": 3
}
```

### `GET /faces/{user_id}/embeddings`

List face embeddings for a user.

### `DELETE /faces/{user_id}/embeddings/{embedding_id}`

Remove a specific face embedding.

---

## Attendance

### `GET /attendance/`

Query attendance logs.

**Query parameters:**

| Param | Type | Description |
|-------|------|-------------|
| `date` | `YYYY-MM-DD` | Filter by date |
| `user_id` | int | Filter by user |
| `department_id` | int | Filter by department |
| `skip` | int | Pagination offset (default 0) |
| `limit` | int | Page size (default 100) |

### `POST /attendance/manual`

Manually create or update an attendance entry. **Admin only.**

**Request body (JSON):**

```json
{
  "user_id": 5,
  "date": "2024-11-01",
  "check_in": "09:00:00",
  "check_out": "17:30:00",
  "notes": "Retroactive entry"
}
```

### `POST /attendance/recognize`

Submit an image for face recognition and automatic attendance marking.

**Request:** `multipart/form-data` with a `file` field.

**Response:**

```json
{
  "recognized": [
    {
      "user_id": 3,
      "full_name": "Bob Jones",
      "confidence": 0.87,
      "action": "check_in"
    }
  ],
  "unknown_count": 1
}
```

### `GET /attendance/summary`

Daily attendance summary with totals.

**Query parameters:** `date` (`YYYY-MM-DD`), optional `department_id`.

---

## Cameras

### `GET /cameras/`

List all configured cameras.

### `POST /cameras/`

Add a camera. **Admin only.**

```json
{
  "name": "Main Entrance",
  "location": "Building A",
  "stream_url": "rtsp://192.168.1.100:554/stream",
  "is_active": true
}
```

### `PUT /cameras/{camera_id}`

Update camera settings. **Admin only.**

### `DELETE /cameras/{camera_id}`

Remove a camera. **Admin only.**

---

## Live Monitoring (WebSocket)

### `WS /camera_ws/{camera_id}`

Connect to a camera stream for live face detection.

**Client → Server:** No messages needed after connect.

**Server → Client** (JSON frames):

```json
{
  "type": "detection",
  "timestamp": "2024-11-01T09:15:32Z",
  "faces": [
    {
      "user_id": 3,
      "full_name": "Bob Jones",
      "confidence": 0.91,
      "bbox": [120, 45, 200, 125]
    }
  ],
  "frame_b64": "<base64-encoded JPEG>"
}
```

---

## Reports

### `GET /reports/daily`

Attendance counts grouped by day.

**Query parameters:** `start_date`, `end_date` (`YYYY-MM-DD`), optional `department_id`.

### `GET /reports/department`

Attendance rates grouped by department for a date range.

---

## Clusters

### `GET /clusters/`

List face clusters of unknown visitors.

### `POST /clusters/run`

Re-run clustering on accumulated unknown face captures. **Admin only.**

### `DELETE /clusters/{cluster_id}`

Delete a cluster. **Admin only.**

---

## Health

### `GET /health`

Returns `{"status": "ok"}` when the backend is ready. Used by Electron to wait before loading the UI.
