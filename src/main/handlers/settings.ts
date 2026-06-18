import { ipcMain, dialog, BrowserWindow, app } from 'electron';
import { defaultSettings } from '../../shared/ipc-types';
import type { AppSettings } from '../../shared/ipc-types';
import * as fs from 'fs';
import * as path from 'path';

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'iris-settings.json');
}

export function registerSettingsHandlers(): void {
  ipcMain.handle('get-settings', async () => {
    try {
      const sp = getSettingsPath();
      if (fs.existsSync(sp)) {
        const stored = fs.readFileSync(sp, 'utf8');
        const parsed = JSON.parse(stored);
        return { ...defaultSettings, ...parsed } as AppSettings;
      }
    } catch (e) {
      console.error('Failed to read settings:', e);
    }
    return defaultSettings;
  });

  ipcMain.handle('save-settings', async (_e, { settings }: { settings: AppSettings }) => {
    try {
      const sp = getSettingsPath();
      fs.writeFileSync(sp, JSON.stringify(settings, null, 2), 'utf8');
      return { success: true };
    } catch (e) {
      console.error('Save failed:', e);
      return { success: false };
    }
  });

  ipcMain.handle('dialog-open-folder', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) || undefined;
    const result = await dialog.showOpenDialog(win!, {
      properties: ['openDirectory'],
    });
    return { path: result.filePaths[0] || null };
  });
}
