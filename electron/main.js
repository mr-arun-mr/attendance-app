'use strict';

const { app, BrowserWindow, ipcMain, dialog, session, shell } = require('electron');
const path = require('path');
const net = require('net');
const http = require('http');
const https = require('https');
const fs = require('fs');
const { spawn } = require('child_process');

// ─── Free port discovery ──────────────────────────────────────────────────────
function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

// ─── Resolve Python binary path ───────────────────────────────────────────────
function getPythonBinary() {
  if (app.isPackaged) {
    const name = process.platform === 'win32' ? 'attendance_backend.exe' : 'attendance_backend';
    return path.join(process.resourcesPath, 'backend', name);
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

function getPythonArgs() {
  if (app.isPackaged) return [];
  return [path.join(__dirname, '..', 'backend', 'start.py')];
}

// ─── Wait for backend health endpoint ─────────────────────────────────────────
function waitForBackend(port, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      const req = http.get(`http://127.0.0.1:${port}/health`, (res) => {
        if (res.statusCode === 200) return resolve();
        schedule();
      });
      req.on('error', schedule);
      req.setTimeout(1000, () => { req.destroy(); schedule(); });
    };
    const schedule = () => {
      if (Date.now() - start > timeoutMs) {
        return reject(new Error('Backend failed to start within 30 seconds'));
      }
      setTimeout(check, 500);
    };
    check();
  });
}

// ─── State ────────────────────────────────────────────────────────────────────
let pyProc = null;
let mainWindow = null;
let backendPort = null;

// ─── Spawn Python subprocess ──────────────────────────────────────────────────
async function startBackend() {
  backendPort = await getFreePort();

  const binary = getPythonBinary();
  const args = getPythonArgs();
  const userData = app.getPath('userData');

  const env = {
    ...process.env,
    BACKEND_PORT: String(backendPort),
    BACKEND_HOST: '127.0.0.1',
    ELECTRON_USER_DATA: userData,
    PYTHONDONTWRITEBYTECODE: '1',
  };

  pyProc = spawn(binary, args, {
    env,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  pyProc.stdout.on('data', (d) => process.stdout.write(`[PY] ${d}`));
  pyProc.stderr.on('data', (d) => process.stderr.write(`[PY] ${d}`));

  pyProc.on('exit', (code, signal) => {
    console.log(`[PY] exited code=${code} signal=${signal}`);
    pyProc = null;
  });

  await waitForBackend(backendPort);
  console.log(`[Electron] Backend ready on port ${backendPort}`);
}

// ─── Restart backend (used after restore) ────────────────────────────────────
async function restartBackend() {
  killBackend();
  await new Promise((r) => setTimeout(r, 500));
  await startBackend();
}

// ─── IPC handlers ─────────────────────────────────────────────────────────────

ipcMain.handle('get-backend-url', () => `http://127.0.0.1:${backendPort}`);

ipcMain.handle('backup-database', async () => {
  const userData = app.getPath('userData');
  const dbPath = path.join(userData, 'attendance.db');

  if (!fs.existsSync(dbPath)) {
    return { success: false, error: 'No database file found. Make sure you have logged in at least once.' };
  }

  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Database Backup',
    defaultPath: `attendance-backup-${new Date().toISOString().slice(0, 10)}.db`,
    filters: [{ name: 'SQLite Database', extensions: ['db'] }],
  });

  if (canceled || !filePath) {
    return { success: false, error: 'Cancelled' };
  }

  try {
    fs.copyFileSync(dbPath, filePath);
    return { success: true, path: filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('restore-database', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Database Backup to Restore',
    filters: [{ name: 'SQLite Database', extensions: ['db'] }],
    properties: ['openFile'],
  });

  if (canceled || filePaths.length === 0) {
    return { success: false, error: 'Cancelled' };
  }

  const srcPath = filePaths[0];
  const userData = app.getPath('userData');
  const dbPath = path.join(userData, 'attendance.db');

  try {
    // Stop backend before replacing the database file
    killBackend();
    await new Promise((r) => setTimeout(r, 800));

    fs.copyFileSync(srcPath, dbPath);

    // Restart backend with the restored database
    await startBackend();

    return { success: true };
  } catch (err) {
    // Attempt to restart backend even if restore failed
    try { await startBackend(); } catch (_) {}
    return { success: false, error: err.message };
  }
});

ipcMain.handle('check-for-updates', () => {
  return new Promise((resolve) => {
    const currentVersion = app.getVersion();
    const options = {
      hostname: 'api.github.com',
      path: '/repos/mr-arun-mr/attendance-app/releases/latest',
      headers: { 'User-Agent': 'attendance-app-desktop' },
      timeout: 8000,
    };

    const req = https.get(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const release = JSON.parse(data);
          const latestTag = (release.tag_name || '').replace(/^v/, '');
          const hasUpdate = latestTag && latestTag !== currentVersion && isNewer(latestTag, currentVersion);
          resolve({
            hasUpdate,
            version: latestTag || null,
            url: release.html_url || null,
          });
        } catch {
          resolve({ hasUpdate: false });
        }
      });
    });

    req.on('error', () => resolve({ hasUpdate: false }));
    req.on('timeout', () => { req.destroy(); resolve({ hasUpdate: false }); });
  });
});

ipcMain.handle('open-external', (_event, url) => {
  shell.openExternal(url);
});

// Simple semver comparison: returns true if a > b
function isNewer(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff > 0) return true;
    if (diff < 0) return false;
  }
  return false;
}

// ─── BrowserWindow ────────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
  });

  // Set Content-Security-Policy allowing dynamic localhost port
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
          `connect-src 'self' http://127.0.0.1:${backendPort} ws://127.0.0.1:${backendPort}; ` +
          `img-src 'self' data: blob: http://127.0.0.1:${backendPort}; ` +
          "media-src 'self' blob:;",
        ],
      },
    });
  });

  const indexPath = app.isPackaged
    ? path.join(__dirname, '..', 'frontend', 'dist', 'index.html')
    : 'http://localhost:5173';

  if (app.isPackaged) {
    mainWindow.loadFile(indexPath);
  } else {
    mainWindow.loadURL(indexPath);
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
}

// ─── Graceful shutdown ────────────────────────────────────────────────────────
function killBackend() {
  if (!pyProc) return;
  pyProc.kill('SIGTERM');
  if (process.platform === 'win32') {
    setTimeout(() => { if (pyProc) pyProc.kill('SIGKILL'); }, 3000);
  }
  pyProc = null;
}

// ─── App lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  try {
    await startBackend();
  } catch (err) {
    console.error('Failed to start backend:', err);
    await dialog.showErrorBox(
      'Startup Error',
      `Could not start the attendance backend.\n\n${err.message}\n\nPlease check that Python dependencies are installed.`
    );
    app.quit();
    return;
  }
  createWindow();
});

app.on('before-quit', killBackend);
app.on('will-quit', killBackend);

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    killBackend();
    app.quit();
  }
});
