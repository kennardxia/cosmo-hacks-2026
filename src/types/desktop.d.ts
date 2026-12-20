export interface DesktopWindowState {
  maximized: boolean;
  fullscreen: boolean;
}

export interface StudyFortDesktopBridge {
  isDesktop: boolean;
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<boolean>;
  toggleFullscreen: () => Promise<boolean>;
  close: () => Promise<void>;
  getWindowState: () => Promise<DesktopWindowState>;
  onWindowState: (cb: (state: DesktopWindowState) => void) => () => void;
  getAppInfo: () => Promise<{
    isDesktop: boolean;
    version: string;
    platform: string;
    savePath: string;
  }>;
  loadSave: () => Promise<{ ok: boolean; data: string | null; path?: string; error?: string }>;
  writeSave: (jsonText: string) => Promise<{ ok: boolean; path?: string; error?: string }>;
  exportSaveDialog: (
    defaultFilename: string,
    jsonText: string
  ) => Promise<{ ok: boolean; canceled: boolean; filePath?: string; error?: string }>;
  importSaveDialog: () => Promise<{
    ok: boolean;
    canceled: boolean;
    filePath?: string;
    data?: string;
    error?: string;
  }>;
}

declare global {
  interface Window {
    studyfortDesktop?: StudyFortDesktopBridge;
  }
}
