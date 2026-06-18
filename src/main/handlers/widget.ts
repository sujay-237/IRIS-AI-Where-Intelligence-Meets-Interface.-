import { ipcMain, BrowserWindow } from 'electron';
import { v4 as uuid } from 'uuid';

const widgetWindows: Map<string, BrowserWindow> = new Map();

const WIDGET_SIZES: Record<string, { w: number; h: number }> = {
  clock: { w: 220, h: 90 },
  weather: { w: 300, h: 130 },
  note: { w: 320, h: 220 },
};

function buildWidgetHtml(type: string, data: Record<string, unknown>): string {
  if (type === 'clock') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{margin:0;padding:16px;font-family:monospace;background:#0D1117cc;color:#00FF88;border:1px solid #00FF8855;border-radius:12px;text-align:center;backdrop-filter:blur(8px);}
      .t{font-size:32px;font-weight:bold;letter-spacing:2px;}
      .d{font-size:11px;color:#00FF88aa;margin-top:4px;}
    </style></head><body><div class="t" id="t">--:--:--</div><div class="d" id="d">...</div>
    <script>function u(){const n=new Date();document.getElementById('t').textContent=n.toLocaleTimeString();document.getElementById('d').textContent=n.toLocaleDateString();}u();setInterval(u,1000);</script>
    </body></html>`;
  }
  if (type === 'weather') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{margin:0;padding:14px;font-family:system-ui;background:linear-gradient(135deg,#0D1117ee,#1a2332ee);color:#fff;border:1px solid #00FF8844;border-radius:14px;backdrop-filter:blur(10px);}
      .c{font-size:13px;color:#00FF88;}
      .t{font-size:30px;font-weight:bold;margin:4px 0;}
      .d{font-size:11px;color:#88ccdd;}
    </style></head><body><div class="c">${(data.city as string) || 'Weather'}</div><div class="t">${(data.temp as number) || '--'}°</div><div class="d">${(data.condition as string) || ''}</div></body></html>`;
  }
  if (type === 'note') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{margin:0;padding:14px;font-family:system-ui;background:#1a1a2eee;color:#fff;border:1px solid #FACC1555;border-radius:12px;backdrop-filter:blur(10px);}
      .h{font-size:12px;color:#FACC15;margin-bottom:6px;font-weight:bold;}
      .b{font-size:12px;line-height:1.5;color:#ddd;white-space:pre-wrap;}
    </style></head><body><div class="h">📝 ${(data.title as string) || 'Note'}</div><div class="b">${(data.content as string) || ''}</div></body></html>`;
  }
  return `<!DOCTYPE html><html><body style="margin:0;padding:14px;background:#0D1117cc;color:#fff;font-family:system-ui;border-radius:12px;">${type}</body></html>`;
}

export function registerWidgetHandlers(_mainWindow: BrowserWindow): void {
  ipcMain.handle(
    'create-widget',
    (_e, { type, data, x, y }: { type: string; data: Record<string, unknown>; x: number; y: number }) => {
      const size = WIDGET_SIZES[type] || { w: 320, h: 180 };
      const html = buildWidgetHtml(type, data);
      const win = new BrowserWindow({
        width: size.w,
        height: size.h,
        x,
        y,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        webPreferences: { sandbox: true, contextIsolation: true },
      });
      win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      const id = uuid();
      widgetWindows.set(id, win);
      win.on('closed', () => widgetWindows.delete(id));
      return { id };
    }
  );

  ipcMain.handle('close-all-widgets', () => {
    for (const win of widgetWindows.values()) {
      try {
        win.close();
      } catch {}
    }
    widgetWindows.clear();
    return { success: true };
  });
}
