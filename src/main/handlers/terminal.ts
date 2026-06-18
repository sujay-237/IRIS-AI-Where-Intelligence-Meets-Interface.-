import { ipcMain } from 'electron';
import { spawn } from 'child_process';
import { homedir } from 'os';

const BLOCKED = [/rm\s+-rf\s+\//i, /format\s+c:/i, /del\s+\/f\s+\/s\s+c:\\windows/i, /mkfs/i];

export function registerTerminalHandlers(): void {
  ipcMain.handle(
    'run-command',
    async (_e, { command, cwd }: { command: string; cwd?: string }) => {
      if (BLOCKED.some((rx) => rx.test(command))) {
        return { output: '', error: 'Command blocked for safety' };
      }
      return new Promise((resolve) => {
        const proc = spawn(command, {
          shell: true,
          cwd: cwd || homedir(),
          windowsHide: true,
        });

        let output = '';
        let errored = false;

        const timer = setTimeout(() => {
          errored = true;
          try {
            proc.kill('SIGKILL');
          } catch {}
          resolve({ output, error: 'Command timed out after 30 seconds' });
        }, 30000);

        proc.stdout.on('data', (d) => (output += d.toString()));
        proc.stderr.on('data', (d) => (output += d.toString()));

        proc.on('error', (err) => {
          clearTimeout(timer);
          if (!errored) resolve({ output, error: err.message });
        });

        proc.on('close', (code) => {
          clearTimeout(timer);
          if (!errored) {
            resolve({
              output,
              error: code === 0 ? undefined : `Exit code ${code}`,
            });
          }
        });
      });
    }
  );

  ipcMain.handle('open-in-vscode', async (_e, { path }: { path: string }) => {
    return new Promise((resolve) => {
      const proc = spawn('code', [path], {
        shell: true,
        windowsHide: true,
        detached: true,
      });
      proc.on('error', () => resolve({ success: false }));
      proc.on('spawn', () => resolve({ success: true }));
      setTimeout(() => resolve({ success: true }), 500);
    });
  });
}
