import { ipcMain } from 'electron';
import { memoryService } from '../services/memory-service';

export function registerMemoryHandlers(): void {
  ipcMain.handle('save-memory', async (_e, { key, value }: { key: string; value: string }) => {
    try {
      await memoryService.saveMemory(key, value);
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('get-memory', async (_e, { query }: { query?: string }) => {
    try {
      const items = await memoryService.getMemory(query);
      return { items };
    } catch {
      return { items: [] };
    }
  });

  ipcMain.handle('save-note', async (_e, { title, content }: { title: string; content: string }) => {
    try {
      const path = await memoryService.saveNote(title, content);
      return { path };
    } catch (e) {
      return { path: '' };
    }
  });

  ipcMain.handle('get-notes', async () => {
    try {
      const notes = await memoryService.getNotes();
      return { notes };
    } catch {
      return { notes: [] };
    }
  });

  ipcMain.handle('index-folder', async (_e, { path }: { path: string }) => {
    try {
      const count = await memoryService.indexFolder(path);
      return { count };
    } catch {
      return { count: 0 };
    }
  });

  ipcMain.handle('ask-oracle', async (_e, { question }: { question: string }) => {
    try {
      const result = await memoryService.askOracle(question);
      return result;
    } catch {
      return { answer: '', sources: [] };
    }
  });
}
