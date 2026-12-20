import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

let mainWindow: BrowserWindow | null = null;

function getSaveFilePath(): string {
  return path.join(app.getPath('userData'), 'studyfort-save.json');
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    frame: false,
    title: 'StudyFort 3D — Cambridge 3D Desktop Studio',
    backgroundColor: '#0C1418',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('studyfort:window:state', {
      maximized: true,
      fullscreen: mainWindow?.isFullScreen() ?? false,
    });
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('studyfort:window:state', {
      maximized: false,
      fullscreen: mainWindow?.isFullScreen() ?? false,
    });
  });

  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('studyfort:window:state', {
      maximized: mainWindow?.isMaximized() ?? false,
      fullscreen: true,
    });
  });

  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('studyfort:window:state', {
      maximized: mainWindow?.isMaximized() ?? false,
      fullscreen: false,
    });
  });

  // F11 Fullscreen shortcut
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      if (mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    const indexHtml = path.join(__dirname, '..', 'dist', 'index.html');
    void mainWindow.loadFile(indexHtml);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ============================================================================
// Secure IPC Handlers (Window Controls + Native Atomic JSON Save)
// ============================================================================
ipcMain.handle('studyfort:window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.handle('studyfort:window:toggleMaximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
  return mainWindow.isMaximized();
});

ipcMain.handle('studyfort:window:toggleFullscreen', () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.handle('studyfort:window:close', () => {
  mainWindow?.close();
});

ipcMain.handle('studyfort:window:getState', () => ({
  maximized: mainWindow?.isMaximized() ?? false,
  fullscreen: mainWindow?.isFullScreen() ?? false,
}));

ipcMain.handle('studyfort:app:info', () => ({
  isDesktop: true,
  version: app.getVersion(),
  platform: process.platform,
  savePath: getSaveFilePath(),
}));

ipcMain.handle('studyfort:save:load', () => {
  const file = getSaveFilePath();
  try {
    if (!fs.existsSync(file)) return { ok: true, data: null, path: file };
    const text = fs.readFileSync(file, 'utf8');
    return { ok: true, data: text, path: file };
  } catch (err) {
    return { ok: false, data: null, error: String(err), path: file };
  }
});

ipcMain.handle('studyfort:save:write', (_event, jsonText: string) => {
  if (typeof jsonText !== 'string' || jsonText.length > 5_000_000) {
    return { ok: false, error: 'Invalid save payload.' };
  }
  const file = getSaveFilePath();
  const tmp = `${file}.tmp`;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(tmp, jsonText, 'utf8');
    fs.renameSync(tmp, file);
    return { ok: true, path: file };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('studyfort:save:exportDialog', async (_event, defaultFilename: string, jsonText: string) => {
  if (!mainWindow) return { ok: false, canceled: true };
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export StudyFort 3D Save Backup',
    defaultPath: path.join(app.getPath('documents'), defaultFilename || 'studyfort-save.json'),
    filters: [{ name: 'StudyFort JSON Backup', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePath) {
    return { ok: false, canceled: true };
  }
  try {
    fs.writeFileSync(result.filePath, jsonText, 'utf8');
    return { ok: true, canceled: false, filePath: result.filePath };
  } catch (err) {
    return { ok: false, canceled: false, error: String(err) };
  }
});

ipcMain.handle('studyfort:save:importDialog', async () => {
  if (!mainWindow) return { ok: false, canceled: true };
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Restore StudyFort 3D Save Backup',
    properties: ['openFile'],
    filters: [{ name: 'StudyFort JSON Backup', extensions: ['json'] }],
  });
  if (result.canceled || result.filePaths.length === 0) {
    return { ok: false, canceled: true };
  }
  try {
    const filePath = result.filePaths[0];
    const data = fs.readFileSync(filePath, 'utf8');
    return { ok: true, canceled: false, filePath, data };
  } catch (err) {
    return { ok: false, canceled: false, error: String(err) };
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
