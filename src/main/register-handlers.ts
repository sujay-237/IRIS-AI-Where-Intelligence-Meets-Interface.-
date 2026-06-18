import { BrowserWindow, ipcMain, app } from 'electron';
import { registerSystemHandlers } from './handlers/system';
import { registerFileHandlers } from './handlers/file';
import { registerTerminalHandlers } from './handlers/terminal';
import { registerAutomationHandlers } from './handlers/automation';
import { registerWidgetHandlers } from './handlers/widget';
import { registerWebHandlers } from './handlers/web';
import { registerMemoryHandlers } from './handlers/memory';
import { registerWindowHandlers } from './handlers/window';
import { registerSettingsHandlers } from './handlers/settings';

export function registerAllHandlers(mainWindow: BrowserWindow): void {
  registerWindowHandlers(mainWindow);
  registerSystemHandlers();
  registerFileHandlers();
  registerTerminalHandlers();
  registerAutomationHandlers();
  registerWidgetHandlers(mainWindow);
  registerWebHandlers();
  registerMemoryHandlers();
  registerSettingsHandlers();

  // Safety: log if any handler throws
  ipcMain.on('error', (e) => console.error('IPC error:', e));
  console.log('[IRIS] All IPC handlers registered. App ready at', new Date().toISOString());
}
