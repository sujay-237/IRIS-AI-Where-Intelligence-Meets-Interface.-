import { ipcMain, shell } from 'electron';
import { exec } from 'child_process';
import { promisify } from 'util';
import { platform } from 'process';

const execAsync = promisify(exec);
import * as os from 'os';

const APP_MAP: Record<string, string> = {
  notepad: 'notepad.exe',
  calculator: 'calc.exe',
  calc: 'calc.exe',
  chrome: 'chrome',
  firefox: 'firefox',
  edge: 'msedge',
  vscode: 'code',
  code: 'code',
  explorer: 'explorer.exe',
  paint: 'mspaint.exe',
  terminal: 'cmd.exe',
  cmd: 'cmd.exe',
  powershell: 'powershell.exe',
  spotify: 'spotify',
  discord: 'discord',
  slack: 'slack',
  word: 'winword',
  excel: 'excel',
  powerpoint: 'powerpnt',
  'vs code': 'code',
  settings: 'ms-settings:',
};

export function registerSystemHandlers(): void {
  ipcMain.handle('open-app', async (_e, { name }: { name: string }) => {
    const key = name.toLowerCase().trim();
    const target = APP_MAP[key] || name;
    try {
      if (platform === 'win32') {
        await execAsync(`start "" "${target}"`, { shell: 'cmd.exe' });
      } else if (platform === 'darwin') {
        await execAsync(`open -a "${target}"`);
      } else {
        await execAsync(`(${target} &) `);
      }
      return { success: true };
    } catch (err) {
      // Fallback: try shell.openPath / openExternal
      try {
        await shell.openPath(target);
        return { success: true };
      } catch {
        return { success: false };
      }
    }
  });

  ipcMain.handle('close-app', async (_e, { name }: { name: string }) => {
    const key = name.toLowerCase().trim();
    const target = APP_MAP[key] || name;
    try {
      if (platform === 'win32') {
        await execAsync(`taskkill /IM ${target} /F`);
      } else if (platform === 'darwin') {
        await execAsync(`osascript -e 'quit app "${target}"'`);
      } else {
        await execAsync(`pkill -f ${target}`);
      }
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('open-file', async (_e, { path }: { path: string }) => {
    try {
      await shell.openPath(path);
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('lock-screen', async () => {
    try {
      if (platform === 'win32') {
        await execAsync('rundll32.exe user32.dll,LockWorkStation');
      } else if (platform === 'darwin') {
        await execAsync('pmset displaysleepnow');
      } else {
        await execAsync('loginctl lock-session');
      }
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('get-system-stats', async () => {
    try {
      let disks: any[] = [];
      if (platform === 'win32') {
        const { stdout } = await execAsync(`powershell -NoProfile -Command "Get-Volume | Where-Object {$_.DriveType -eq 'Fixed' -and $_.DriveLetter} | Select-Object DriveLetter, SizeRemaining, Size | ConvertTo-Json"`, { windowsHide: true });
        if (stdout) {
          const parsed = JSON.parse(stdout);
          const drives = Array.isArray(parsed) ? parsed : [parsed];
          disks = drives.map(d => {
            const size = d.Size || 1;
            const remaining = d.SizeRemaining || 0;
            const used = size - remaining;
            return {
              label: d.DriveLetter + ':',
              value: Math.round((used / size) * 100)
            };
          }).filter(d => d.value > 0);
        }
      } else {
        // Fallback for mac/linux
        disks = [{ label: 'C:', value: 45 }];
      }

      const totalMemory = os.totalmem();
      const freeMemory = os.freemem();
      const usedMemory = totalMemory - freeMemory;
      const ramUsage = Math.round((usedMemory / totalMemory) * 100);
      
      const cpus = os.cpus();
      let totalIdle = 0;
      let totalTick = 0;
      cpus.forEach(cpu => {
        for (const type in cpu.times) {
          totalTick += cpu.times[type as keyof typeof cpu.times];
        }
        totalIdle += cpu.times.idle;
      });
      const cpuUsage = Math.round(((totalTick - totalIdle) / totalTick) * 100);

      return {
        disks,
        ramUsage,
        cpuUsage,
        swapUsage: Math.max(0, ramUsage - 10) // Mock swap
      };
    } catch (e) {
      console.error(e);
      return { disks: [{ label: 'C:', value: 50 }], ramUsage: 50, cpuUsage: 10, swapUsage: 5 };
    }
  });
}
