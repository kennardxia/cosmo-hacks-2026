import { contextBridge, ipcRenderer } from 'electron';

export interface WindowStatePayload {
  maximized: boolean;
  fullscreen: boolean;
}

const api = {
  isDesktop: true,
  minimize: (): Promise<void> => ipcRenderer.invoke('studyfort:window:minimize'),
  toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('studyfort:window:toggleMaximize'),
  toggleFullscreen: (): Promise<boolean> => ipcRenderer.invoke('studyfort:window:toggleFullscreen'),
  close: (): Promise<void> => ipcRenderer.invoke('studyfort:window:close'),
  getWindowState: (): Promise<WindowStatePayload> => ipcRenderer.invoke('studyfort:window:getState'),
  onWindowState: (cb: (state: WindowStatePayload) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: WindowStatePayload) => cb(payload);
    ipcRenderer.on('studyfort:window:state', listener);
    return () => ipcRenderer.removeListener('studyfort:window:state', listener);
  },
  getAppInfo: (): Promise<{ isDesktop: boolean; version: string; platform: string; savePath: string }> =>
    ipcRenderer.invoke('studyfort:app:info'),
  loadSave: (): Promise<{ ok: boolean; data: string | null; path?: string; error?: string }> =>
    ipcRenderer.invoke('studyfort:save:load'),
  writeSave: (jsonText: string): Promise<{ ok: boolean; path?: string; error?: string }> =>
    ipcRenderer.invoke('studyfort:save:write', jsonText),
  exportSaveDialog: (
    defaultFilename: string,
    jsonText: string
  ): Promise<{ ok: boolean; canceled: boolean; filePath?: string; error?: string }> =>
    ipcRenderer.invoke('studyfort:save:exportDialog', defaultFilename, jsonText),
  importSaveDialog: (): Promise<{
    ok: boolean;
    canceled: boolean;
    filePath?: string;
    data?: string;
    error?: string;
  }> => ipcRenderer.invoke('studyfort:save:importDialog'),
};

contextBridge.exposeInMainWorld('studyfortDesktop', api);
