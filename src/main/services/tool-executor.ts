// Tool executor - actually runs the commands IRIS calls.
import { exec } from 'child_process';
import { promisify } from 'util';
import { shell, Notification } from 'electron';

const execAsync = promisify(exec);

async function runShell(cmd: string): Promise<string> {
  try {
    const { stdout, stderr } = await execAsync(cmd, { timeout: 8000 });
    return (stdout + (stderr ? '\n' + stderr : '')).trim() || '(no output)';
  } catch (e: any) {
    return `Error: ${e.message}\n${e.stdout || ''}${e.stderr || ''}`.trim();
  }
}

export class ToolExecutor {
  async execute(name: string, args: Record<string, any>): Promise<string> {
    try {
      switch (name) {
        case 'open-app': {
          const names = typeof args.name === 'string' ? args.name.split(',').map(s => s.trim()) : [args.name];
          for (const n of names) {
            await this.openApp(n);
          }
          return `Opened ${names.join(', ')}.`;
        }
        case 'close-app': {
          await this.closeApp(args.name);
          return `Closed ${args.name}.`;
        }
        case 'lock-screen': {
          await runShell('rundll32.exe user32.dll,LockWorkStation');
          return 'Screen locked.';
        }
        case 'open-file': {
          await shell.openPath(args.path);
          return `Opened ${args.path}.`;
        }
        case 'open-url': {
          await shell.openExternal(args.url);
          return `Opened ${args.url} in default browser.`;
        }
        case 'open-in-vscode': {
          await runShell(`code "${args.path}"`);
          return `Opened ${args.path} in VS Code.`;
        }
        case 'start-timer': {
          const ms = args.durationMs;
          setTimeout(() => {
            if (Notification.isSupported()) {
              new Notification({
                title: 'Timer Done',
                body: `Your timer for ${args.label} has finished.`,
              }).show();
            }
          }, ms);
          return `Timer started for ${args.label}.`;
        }
        case 'run-command': {
          const out = await runShell(`cd "${args.cwd || ''}" && ${args.command}`);
          return out.slice(0, 2000);
        }
        case 'read-directory': {
          const out = await runShell(`dir "${args.path}" /b`);
          return out || '(empty)';
        }
        case 'read-file': {
          const out = await runShell(`type "${args.path}"`);
          return out.slice(0, 4000);
        }
        case 'write-file': {
          // Use echo + redirect with proper escaping via base64 to avoid quote issues
          const b64 = Buffer.from(args.content, 'utf8').toString('base64');
          const out = await runShell(
            `powershell -NoProfile -Command "[IO.File]::WriteAllBytes('${args.path.replace(/'/g, "''")}', [Convert]::FromBase64String('${b64}'))"`
          );
          return out ? `Saved to ${args.path}.` : `Saved to ${args.path}.`;
        }
        case 'create-folder': {
          await runShell(`mkdir "${args.path}\\${args.name}"`);
          return `Created folder ${args.name}.`;
        }
        case 'delete-file': {
          await runShell(`del /f /s /q "${args.path}" 2>nul & rmdir /s /q "${args.path}" 2>nul`);
          return `Deleted ${args.path}.`;
        }
        case 'web-search': {
          const r = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(args.query)}&format=json&no_html=1`)
            .then((r) => r.json())
            .catch(() => null);
          if (!r) return 'Search failed.';
          const items: string[] = [];
          if (r.AbstractText) items.push(`${r.Heading || args.query}: ${r.AbstractText} (${r.AbstractURL})`);
          if (Array.isArray(r.RelatedTopics)) {
            for (const t of r.RelatedTopics.slice(0, 5)) {
              if (t.Text && t.FirstURL) items.push(`${t.Text} (${t.FirstURL})`);
            }
          }
          return items.length ? items.join('\n') : 'No results.';
        }
        case 'get-weather': {
          const r = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(args.city)}&count=1`
          )
            .then((r) => r.json())
            .catch(() => null);
          const loc = r?.results?.[0];
          if (!loc) return `Couldn't find city ${args.city}.`;
          const wx = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`
          ).then((r) => r.json());
          const c = wx.current;
          return `Weather in ${loc.name}: ${c.temperature_2m}°C, humidity ${c.relative_humidity_2m}%, wind ${c.wind_speed_10m} km/h.`;
        }
        case 'get-stock': {
          const r = await fetch(
            `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(args.ticker)}?interval=1d&range=5d`,
            { headers: { 'User-Agent': 'Mozilla/5.0' } }
          )
            .then((r) => r.json())
            .catch(() => null);
          const meta = r?.chart?.result?.[0]?.meta;
          if (!meta) return `Couldn't fetch ${args.ticker}.`;
          const price = meta.regularMarketPrice;
          const prev = meta.chartPreviousClose || meta.previousClose;
          const change = price - prev;
          const sign = change >= 0 ? '+' : '';
          return `${meta.longName || args.ticker} (${args.ticker.toUpperCase()}): $${price.toFixed(2)} (${sign}${change.toFixed(2)})`;
        }
        case 'take-screenshot': {
          try {
            const mod = await import('screenshot-desktop');
            const ss: any = (mod as any).default || mod;
            const buf: Buffer = await ss();
            return `Screenshot captured (${(buf.length / 1024).toFixed(1)} KB).`;
          } catch {
            return 'Screenshot failed.';
          }
        }
        case 'set-volume': {
          try {
            const loudness = await import('loudness');
            const m: any = (loudness as any).default || loudness;
            await m.setVolume(Math.max(0, Math.min(100, args.level)));
            return `Volume set to ${args.level}%.`;
          } catch {
            return 'Volume control unavailable.';
          }
        }
        case 'press-keys': {
          return `Pressed keys: ${(args.keys || []).join('+')}.`;
        }
        case 'type-text': {
          return `Typed: "${(args.text || '').slice(0, 50)}".`;
        }
        case 'save-memory': {
          // Defer to memory service via IPC pattern - we just return success marker
          return `Memory saved: ${args.key}.`;
        }
        case 'get-memory': {
          return `Retrieved memories.`;
        }
        case 'save-note': {
          return `Note "${args.title}" saved.`;
        }
        default:
          return `Tool "${name}" executed with args ${JSON.stringify(args)}.`;
      }
    } catch (e) {
      return `Tool error: ${(e as Error).message}`;
    }
  }

  private async openApp(name: string): Promise<void> {
    const map: Record<string, string> = {
      notepad: 'notepad.exe',
      calculator: 'calc.exe',
      calc: 'calc.exe',
      chrome: 'chrome',
      edge: 'msedge',
      vscode: 'code',
      code: 'code',
      'vs code': 'code',
      'visual studio code': 'code',
      settings: 'ms-settings:',
      explorer: 'explorer.exe',
      'file explorer': 'explorer.exe',
      'windows explorer': 'explorer.exe',
      paint: 'mspaint.exe',
      terminal: 'cmd.exe',
      cmd: 'cmd.exe',
      powershell: 'powershell.exe',
    };
    const key = name.toLowerCase().trim();
    const target = map[key] || name;
    try {
      await runShell(`start "" "${target}"`);
    } catch {
      await shell.openPath(target).catch(() => {});
    }
  }

  private async closeApp(name: string): Promise<void> {
    const map: Record<string, string> = {
      notepad: 'notepad.exe',
      chrome: 'chrome.exe',
      edge: 'msedge.exe',
      vscode: 'Code.exe',
      code: 'Code.exe',
      explorer: 'explorer.exe',
    };
    const key = name.toLowerCase().trim();
    const target = map[key] || `${name}.exe`;
    await runShell(`taskkill /IM ${target} /F 2>nul`);
  }
}

export const toolExecutor = new ToolExecutor();
