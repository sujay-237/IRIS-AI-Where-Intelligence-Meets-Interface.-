import { ipcMain } from 'electron';
import { promises as fsp, existsSync, statSync } from 'fs';
import { join, extname } from 'path';

const BINARY_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.exe', '.zip', '.rar', '.webp']);
const TEXT_EXT = new Set([
  '.txt', '.md', '.json', '.ts', '.tsx', '.js', '.jsx', '.css', '.html',
  '.xml', '.yml', '.yaml', '.csv', '.log', '.py', '.java', '.c', '.cpp',
  '.h', '.rs', '.go', '.rb', '.php', '.sh', '.bat', '.ini', '.env', '.toml',
]);

export function registerFileHandlers(): void {
  ipcMain.handle('read-directory', async (_e, { path }: { path: string }) => {
    try {
      if (!existsSync(path)) return { files: [], error: 'Path not found' };
      const entries = await fsp.readdir(path, { withFileTypes: true });
      const files = await Promise.all(
        entries.map(async (entry) => {
          const fullPath = join(path, entry.name);
          let size = 0;
          let modified = new Date().toISOString();
          try {
            const stat = await fsp.stat(fullPath);
            size = stat.size;
            modified = stat.mtime.toISOString();
          } catch {}
          return {
            name: entry.name,
            path: fullPath,
            type: entry.isDirectory() ? ('folder' as const) : ('file' as const),
            size,
            modified,
            extension: entry.isDirectory() ? undefined : extname(entry.name).toLowerCase(),
          };
        })
      );
      return { files };
    } catch (err) {
      return { files: [], error: (err as Error).message };
    }
  });

  ipcMain.handle('create-folder', async (_e, { path, name }: { path: string; name: string }) => {
    try {
      await fsp.mkdir(join(path, name), { recursive: true });
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('read-file', async (_e, { path }: { path: string }) => {
    try {
      if (!existsSync(path)) return { content: '', error: 'File not found' };
      const stat = statSync(path);
      if (stat.size > 5 * 1024 * 1024) return { content: '', error: 'File too large (>5MB)' };
      const ext = extname(path).toLowerCase();
      if (BINARY_EXT.has(ext)) {
        const buf = await fsp.readFile(path);
        return { content: buf.toString('base64') };
      }
      if (TEXT_EXT.has(ext) || ext === '') {
        const text = await fsp.readFile(path, 'utf8');
        return { content: text };
      }
      // Try text first
      try {
        return { content: await fsp.readFile(path, 'utf8') };
      } catch {
        return { content: '', error: 'Cannot read binary file' };
      }
    } catch (err) {
      return { content: '', error: (err as Error).message };
    }
  });

  ipcMain.handle('write-file', async (_e, { path, content }: { path: string; content: string }) => {
    try {
      await fsp.writeFile(path, content, 'utf8');
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  });

  ipcMain.handle('delete-file', async (_e, { path }: { path: string }) => {
    try {
      await fsp.rm(path, { recursive: true, force: true });
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('copy-file', async (_e, { src, dest }: { src: string; dest: string }) => {
    try {
      await fsp.cp(src, dest, { recursive: true });
      return { success: true };
    } catch {
      return { success: false };
    }
  });
}
