import { app, BrowserWindow, Tray, Menu, nativeImage, globalShortcut, shell } from 'electron';
import { join } from 'path';
import { WindowManager } from './window-manager';
import { registerAllHandlers } from './register-handlers';
import { setupAIHandler } from './services/ai-service';
import { MemoryService } from './services/memory-service';

let windowManager: WindowManager | null = null;
let tray: Tray | null = null;
let memoryService: MemoryService | null = null;

// Make app a single instance lock
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

app.on('second-instance', () => {
  windowManager?.show();
});

async function createTray(): Promise<void> {
  // Use a tiny built-in icon (transparent png 16x16)
  const icon = nativeImage.createEmpty();
  try {
    const iconPath = join(__dirname, '../../resources/icon.png');
    tray = new Tray(icon.isEmpty() ? iconPath : icon);
  } catch {
    tray = new Tray(icon);
  }

  tray.setToolTip('IRIS AI');
  const menu = Menu.buildFromTemplate([
    { label: 'Show IRIS', click: () => windowManager?.show() },
    { label: 'Hide IRIS', click: () => windowManager?.hide() },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', () => {
    if (!windowManager) return;
    if (windowManager.getWindow()?.isVisible()) windowManager.hide();
    else windowManager.show();
  });
}

app.whenReady().then(async () => {
  // Force GPU accel for animations
  app.commandLine.appendSwitch('enable-gpu-rasterization');
  app.commandLine.appendSwitch('enable-zero-copy');

  windowManager = new WindowManager();
  const win = windowManager.createWindow();

  // Allow microphone access without prompting
  win.webContents.session.setPermissionRequestHandler((webContents, permission, callback) => {
    if (permission === 'media') {
      callback(true);
    } else {
      callback(false);
    }
  });

  // Initialize memory in background
  memoryService = new MemoryService();
  memoryService.init().catch((e) => console.error('Memory init error:', e));

  // Register all IPC handlers
  registerAllHandlers(win);
  setupAIHandler(win);

  // Global shortcut - Ctrl+Shift+Space toggles window
  globalShortcut.register('Ctrl+Shift+Space', () => {
    if (!windowManager) return;
    if (windowManager.getWindow()?.isVisible()) windowManager.hide();
    else windowManager.show();
  });

  // Try to create tray (non-fatal)
  try {
    await createTray();
  } catch (e) {
    console.warn('Tray creation failed (non-fatal):', e);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      windowManager?.createWindow();
    } else {
      windowManager?.show();
    }
  });
});

// Track if we're quitting intentionally so window-close handler doesn't intercept
(global as any).__iris_quitting__ = false;

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  (global as any).__iris_quitting__ = true;
  globalShortcut.unregisterAll();
  tray?.destroy();
});

app.on('web-contents-created', (_, contents) => {
  // Block navigation away from the app
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://') && !url.startsWith('http://localhost')) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });
});
