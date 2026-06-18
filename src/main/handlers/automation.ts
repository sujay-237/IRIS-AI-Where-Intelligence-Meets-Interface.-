import { ipcMain } from 'electron';
import { join } from 'path';
import { existsSync } from 'fs';

let nutReady = false;

async function getNut(): Promise<typeof import('@nut-tree-fork/nut-js') | null> {
  if (nutReady) return await import('@nut-tree-fork/nut-js');
  try {
    const nut = await import('@nut-tree-fork/nut-js');
    nutReady = true;
    return nut;
  } catch (e) {
    console.warn('[automation] nut-js unavailable:', (e as Error).message);
    return null;
  }
}

const KEY_MAP: Record<string, string> = {
  ctrl: 'LeftControl',
  control: 'LeftControl',
  alt: 'LeftAlt',
  shift: 'LeftShift',
  enter: 'Return',
  return: 'Return',
  esc: 'Escape',
  escape: 'Escape',
  space: 'Space',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Delete',
  del: 'Delete',
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  home: 'Home',
  end: 'End',
  pageup: 'PageUp',
  pagedown: 'PageDown',
};

async function mapKey(key: string): Promise<string | null> {
  const lower = key.toLowerCase();
  if (KEY_MAP[lower]) return KEY_MAP[lower];
  if (lower.length === 1 && /[a-z]/.test(lower)) return `Key${lower.toUpperCase()}`;
  if (/^\d$/.test(lower)) return `Digit${lower}`;
  return null;
}

export function registerAutomationHandlers(): void {
  ipcMain.handle('click-screen', async (_e, { x, y }: { x: number; y: number }) => {
    try {
      const nut = await getNut();
      if (!nut) return { success: false };
      const { mouse, Point } = nut;
      await mouse.setPosition(new Point(x, y));
      await mouse.leftClick();
      return { success: true };
    } catch (e) {
      return { success: false };
    }
  });

  ipcMain.handle('scroll-screen', async (_e, { direction, amount }: { direction: 'up' | 'down'; amount: number }) => {
    try {
      const nut = await getNut();
      if (!nut) return { success: false };
      const { mouse } = nut;
      const n = Math.max(1, Math.min(20, amount));
      if (direction === 'up') {
        for (let i = 0; i < n; i++) await mouse.scrollUp(1);
      } else {
        for (let i = 0; i < n; i++) await mouse.scrollDown(1);
      }
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('press-keys', async (_e, { keys }: { keys: string[] }) => {
    try {
      const nut = await getNut();
      if (!nut) return { success: false };
      const { keyboard, Key } = nut;
      const mapped = (await Promise.all(keys.map(mapKey))).filter(Boolean) as string[];
      const keyObjs = mapped.map((k) => (Key as any)[k]);
      if (keyObjs.some((k) => !k)) return { success: false };
      await keyboard.pressKey(...keyObjs);
      await keyboard.releaseKey(...keyObjs);
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('type-text', async (_e, { text }: { text: string }) => {
    try {
      const nut = await getNut();
      if (!nut) return { success: false };
      const { keyboard, Key } = nut;
      const clipboardy = (await import('clipboardy')).default;
      await clipboardy.write(text);
      await keyboard.pressKey(Key.LeftControl, Key.V);
      await keyboard.releaseKey(Key.LeftControl, Key.V);
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('take-screenshot', async (_e, { savePath }: { savePath?: string }) => {
    try {
      const screenshotMod = await import('screenshot-desktop');
      const screenshot = (screenshotMod as any).default || screenshotMod;
      const img: Buffer = await screenshot();
      if (savePath) {
        const fs = await import('fs/promises');
        await fs.writeFile(savePath, img);
      }
      return { base64: img.toString('base64') };
    } catch (e) {
      return { base64: '', error: (e as Error).message };
    }
  });

  ipcMain.handle(
    'read-screen-text',
    async (_e, { region }: { region?: { x: number; y: number; w: number; h: number } }) => {
      try {
        const screenshotMod = await import('screenshot-desktop');
        const screenshot = (screenshotMod as any).default || screenshotMod;
        let img: Buffer = await screenshot();

        if (region) {
          try {
            const sharp = (await import('sharp')).default;
            img = await sharp(img)
              .extract({ left: region.x, top: region.y, width: region.w, height: region.h })
              .toBuffer();
          } catch {}
        }

        const tesseractMod = await import('tesseract.js');
        const createWorker = (tesseractMod as any).createWorker || tesseractMod.default?.createWorker;
        const worker = await createWorker('eng');

        const resourcesPath = join(process.cwd(), 'eng.traineddata');
        const trainedDataPath = existsSync(resourcesPath) ? resourcesPath : undefined;

        let result: string;
        if (trainedDataPath) {
          const { recognize } = await import('tesseract.js');
          const r = await recognize(img, 'eng', { langPath: process.cwd() });
          result = r.data.text;
        } else {
          const { data } = await worker.recognize(img);
          result = data.text;
        }

        try {
          await worker.terminate?.();
        } catch {}
        return { text: result };
      } catch (e) {
        return { text: '' };
      }
    }
  );

  ipcMain.handle(
    'move-window',
    async (
      _e,
      {
        appName,
        x,
        y,
        w,
        h,
      }: { appName: string; x: number; y: number; w?: number; h?: number }
    ) => {
      try {
        const nwmMod = await import('node-window-manager');
        const nwm = (nwmMod as any).default || nwmMod;
        const windows = nwm.getWindows();
        const target = windows.find((win: any) =>
          win.getTitle().toLowerCase().includes(appName.toLowerCase())
        );
        if (target) {
          target.setBounds({
            x,
            y,
            width: w || 800,
            height: h || 600,
          });
          return { success: true };
        }
        return { success: false };
      } catch {
        return { success: false };
      }
    }
  );

  ipcMain.handle('set-volume', async (_e, { level }: { level: number }) => {
    try {
      const loudnessMod = await import('loudness');
      const loudness = (loudnessMod as any).default || loudnessMod;
      const v = Math.max(0, Math.min(100, level));
      await loudness.setVolume(v);
      return { success: true };
    } catch {
      return { success: false };
    }
  });
}
