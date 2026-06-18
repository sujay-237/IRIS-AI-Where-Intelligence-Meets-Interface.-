import { BrowserWindow, app } from 'electron';
import { join } from 'path';

export class WindowManager {
  private mainWindow: BrowserWindow | null = null;

  createWindow(): BrowserWindow {
    const win = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 960,
      minHeight: 600,
      frame: false,
      backgroundColor: '#0A0E1A',
      icon: join(__dirname, '../../resources/icon.png'),
      titleBarStyle: 'hidden',
      titleBarOverlay: {
        color: '#0A0E1A',
        symbolColor: '#00FF88',
        height: 32,
      },
      show: false,
      webPreferences: {
        preload: join(__dirname, '../preload/index.mjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        backgroundThrottling: false,
      },
    });

    win.once('ready-to-show', () => {
      win.show();
    });

    if (process.env['ELECTRON_RENDERER_URL']) {
      win.loadURL(process.env['ELECTRON_RENDERER_URL']);
    } else {
      win.loadFile(join(__dirname, '../renderer/index.html'));
    }

    // DevTools shortcut
    win.webContents.on('before-input-event', (event, input) => {
      if (input.control && input.shift && input.key.toLowerCase() === 'i') {
        win.webContents.toggleDevTools();
        event.preventDefault();
      }
      if (input.control && input.key.toLowerCase() === 'r') {
        win.webContents.reload();
        event.preventDefault();
      }
    });

    // Hide to tray instead of closing (unless we're really quitting)
    win.on('close', (e) => {
      const reallyQuitting = (global as any).__iris_quitting__ === true;
      if (!reallyQuitting) {
        e.preventDefault();
        win.hide();
      }
    });

    win.webContents.on('console-message', (event, level, message, line, sourceId) => {
      console.log(`[Renderer] ${message} (${sourceId}:${line})`);
    });

    this.mainWindow = win;
    return win;
  }

  getWindow(): BrowserWindow | null {
    return this.mainWindow;
  }

  show(): void {
    this.mainWindow?.show();
    this.mainWindow?.focus();
  }

  hide(): void {
    this.mainWindow?.hide();
  }

  destroy(): void {
    this.mainWindow?.destroy();
    this.mainWindow = null;
  }
}
