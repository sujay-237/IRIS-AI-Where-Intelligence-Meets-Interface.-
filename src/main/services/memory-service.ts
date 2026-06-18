// LanceDB memory service with embeddings, notes, and codebase indexing.
import { app } from 'electron';
import { join } from 'path';
import { promises as fsp, existsSync } from 'fs';
import { v4 as uuid } from 'uuid';

interface MemoryRow {
  id: string;
  key: string;
  value: string;
  timestamp: number;
  vector: number[];
}

interface NoteRow {
  id: string;
  title: string;
  content: string;
  preview: string;
  created: number;
  path: string;
  vector: number[];
}

interface CodeChunk {
  id: string;
  filePath: string;
  chunk: string;
  start: number;
  vector: number[];
}

type Embedder = (text: string, opts?: any) => Promise<any>;

export class MemoryService {
  private initialized = false;
  private db: any = null;
  private embedder: Embedder | null = null;
  private dbPath: string;
  private memoryCache: MemoryRow[] = []; // in-memory fallback
  private notesCache: NoteRow[] = [];
  private codeCache: CodeChunk[] = [];
  private lanceOk = false;

  constructor() {
    this.dbPath = join(app.getPath('userData'), 'iris-memory');
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    try {
      // Try LanceDB
      const lancedb = await import('@lancedb/lancedb');
      await fsp.mkdir(this.dbPath, { recursive: true });
      this.db = await lancedb.connect(this.dbPath);
      this.lanceOk = true;
      console.log('[memory] LanceDB connected at', this.dbPath);
    } catch (e) {
      console.warn('[memory] LanceDB unavailable, using in-memory fallback:', (e as Error).message);
      this.lanceOk = false;
    }

    // Try to load embedder (lazy)
    try {
      const tf: any = await import('@xenova/transformers');
      this.embedder = await tf.pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      console.log('[memory] Embedder loaded');
    } catch (e) {
      console.warn('[memory] Embedder unavailable, using keyword fallback:', (e as Error).message);
      this.embedder = null;
    }

    this.initialized = true;
  }

  private async embed(text: string): Promise<number[]> {
    if (this.embedder) {
      try {
        const out = await this.embedder(text, { pooling: 'mean', normalize: true });
        const data = out?.data;
        if (data) {
          // data could be Float32Array, BigInt64Array, or Array
          return Array.from(data as ArrayLike<number>);
        }
      } catch {}
    }
    // Keyword hash fallback: 384-dim vector
    const vec = new Array(384).fill(0);
    const lower = text.toLowerCase();
    for (let i = 0; i < lower.length; i++) {
      const c = lower.charCodeAt(i);
      vec[c % 384] += 1;
    }
    const norm = Math.sqrt(vec.reduce((a: number, b: number) => a + b * b, 0)) || 1;
    return vec.map((v) => v / norm);
  }

  private async getMemoryTable() {
    if (!this.lanceOk) return null;
    try {
      return await this.db.openTable('memories');
    } catch {
      // table doesn't exist yet; we'll create on first add
      return null;
    }
  }

  private async createMemoryTable() {
    if (!this.lanceOk) return null;
    try {
      const placeholder: any = {
        id: '_init_',
        key: '_init_',
        value: '_init_',
        timestamp: 0,
        vector: new Array(384).fill(0),
      };
      const t = await this.db.createTable('memories', [placeholder]);
      // Remove init row
      try {
        await t.delete("id = '_init_'");
      } catch {}
      return t;
    } catch (e) {
      return null;
    }
  }

  async saveMemory(key: string, value: string): Promise<void> {
    await this.init();
    const vec = await this.embed(`${key}: ${value}`);
    const row: MemoryRow = { id: uuid(), key, value, timestamp: Date.now(), vector: vec };

    if (this.lanceOk) {
      try {
        let table = await this.getMemoryTable();
        if (!table) table = await this.createMemoryTable();
        if (table) {
          // Delete existing with same key
          try {
            await table.delete(`key = '${key.replace(/'/g, "''")}'`);
          } catch {}
          await table.add([row]);
        }
      } catch (e) {
        console.warn('[memory] LanceDB save failed:', (e as Error).message);
      }
    }
    // Always update in-memory cache as fallback
    this.memoryCache = this.memoryCache.filter((m) => m.key !== key);
    this.memoryCache.push(row);
  }

  async getMemory(query?: string): Promise<any[]> {
    await this.init();

    let items: any[] = [];

    if (this.lanceOk) {
      try {
        const table = await this.getMemoryTable();
        if (table) {
          if (query) {
            const vec = await this.embed(query);
            const results = await table.search(vec).limit(8).toArray();
            items = results.map((r: any) => ({
              id: r.id,
              key: r.key,
              value: r.value,
              timestamp: r.timestamp,
              score: r._distance,
            }));
          } else {
            const results = await table.filter('timestamp > 0').limit(20).toArray();
            items = results
              .map((r: any) => ({ id: r.id, key: r.key, value: r.value, timestamp: r.timestamp }))
              .sort((a: any, b: any) => b.timestamp - a.timestamp);
          }
          return items;
        }
      } catch {}
    }

    // Fallback to in-memory
    let pool: MemoryRow[] = this.memoryCache;
    if (query) {
      const q = query.toLowerCase();
      pool = pool.filter(
        (m) => m.key.toLowerCase().includes(q) || m.value.toLowerCase().includes(q)
      );
    }
    items = pool
      .map((m: MemoryRow) => ({ id: m.id, key: m.key, value: m.value, timestamp: m.timestamp }))
      .sort((a: any, b: any) => b.timestamp - a.timestamp);
    return items;
  }

  async saveNote(title: string, content: string): Promise<string> {
    await this.init();
    const preview = content.slice(0, 200);
    const notesDir = join(app.getPath('documents'), 'IRIS Notes');
    await fsp.mkdir(notesDir, { recursive: true });
    const filePath = join(notesDir, `${title.replace(/[^a-z0-9-_\. ]/gi, '_')}.md`);
    await fsp.writeFile(filePath, `# ${title}\n\n${content}\n`, 'utf8');

    const vec = await this.embed(`${title} ${content}`);
    const row: NoteRow = {
      id: uuid(),
      title,
      content,
      preview,
      created: Date.now(),
      path: filePath,
      vector: vec,
    };

    if (this.lanceOk) {
      try {
        let table: any;
        try {
          table = await this.db.openTable('notes');
        } catch {
          table = await this.db.createTable('notes', [
            { id: '_init_', title: '_init_', content: '', preview: '', created: 0, path: '', vector: new Array(384).fill(0) },
          ]);
          try { await table.delete("id = '_init_'"); } catch {}
        }
        if (table) await table.add([row]);
      } catch {}
    }
    this.notesCache.push(row);
    return filePath;
  }

  async getNotes(): Promise<any[]> {
    await this.init();
    if (this.lanceOk) {
      try {
        const table = await this.db.openTable('notes');
        const results = await table.filter('created > 0').limit(50).toArray();
        return results
          .map((r: any) => ({
            id: r.id,
            title: r.title,
            preview: r.preview || (r.content || '').slice(0, 200),
            path: r.path,
            created: r.created,
            content: r.content,
          }))
          .sort((a: any, b: any) => b.created - a.created);
      } catch {}
    }
    return this.notesCache
      .map((n) => ({
        id: n.id,
        title: n.title,
        preview: n.preview,
        path: n.path,
        created: n.created,
        content: n.content,
      }))
      .sort((a, b) => b.created - a.created);
  }

  async indexFolder(path: string): Promise<number> {
    await this.init();
    if (!existsSync(path)) return 0;

    const TEXT_EXT = new Set([
      '.ts', '.tsx', '.js', '.jsx', '.py', '.java', '.c', '.cpp', '.h', '.rs', '.go',
      '.rb', '.php', '.md', '.txt', '.json', '.css', '.html', '.yml', '.yaml',
    ]);

    const chunks: CodeChunk[] = [];

    async function walk(dir: string) {
      try {
        const entries = await fsp.readdir(dir, { withFileTypes: true });
        for (const e of entries) {
          if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
          const full = join(dir, e.name);
          if (e.isDirectory()) await walk(full);
          else if (e.isFile()) {
            const ext = e.name.slice(e.name.lastIndexOf('.')).toLowerCase();
            if (TEXT_EXT.has(ext)) {
              try {
                const text = await fsp.readFile(full, 'utf8');
                const lines = text.split('\n');
                const SIZE = 50;
                for (let i = 0; i < lines.length; i += SIZE) {
                  const slice = lines.slice(i, i + SIZE).join('\n');
                  chunks.push({
                    id: uuid(),
                    filePath: full,
                    chunk: slice,
                    start: i,
                    vector: [], // filled after
                  });
                }
              } catch {}
            }
          }
        }
      } catch {}
    }

    await walk(path);

    // Embed
    for (const c of chunks) {
      c.vector = await this.embed(c.chunk);
    }

    // Store
    if (this.lanceOk && chunks.length > 0) {
      try {
        let table: any;
        try {
          table = await this.db.openTable('codebase');
        } catch {
          table = await this.db.createTable('codebase', [
            { id: '_init_', filePath: '', chunk: '', start: 0, vector: new Array(384).fill(0) },
          ]);
          try { await table.delete("id = '_init_'"); } catch {}
        }
        if (table) await table.add(chunks);
      } catch {}
    }
    this.codeCache.push(...chunks);
    return chunks.length;
  }

  async askOracle(question: string): Promise<{ answer: string; sources: string[] }> {
    await this.init();
    if (this.lanceOk) {
      try {
        const table = await this.db.openTable('codebase');
        const vec = await this.embed(question);
        const results = await table.search(vec).limit(6).toArray();
        const sources: string[] = Array.from(new Set(results.map((r: any) => r.filePath as string))) as string[];
        const answer = results
          .map((r: any) => `// ${r.filePath}:${r.start}\n${r.chunk}`)
          .join('\n\n---\n\n');
        return { answer, sources };
      } catch {
        return { answer: 'No codebase indexed yet.', sources: [] };
      }
    }
    if (this.codeCache.length === 0) return { answer: 'No codebase indexed yet.', sources: [] };
    const q = question.toLowerCase();
    const scored = this.codeCache
      .map((c: CodeChunk) => ({
        c,
        score: (c.chunk.toLowerCase().match(new RegExp(q.split(' ').join('|'), 'g')) || []).length,
      }))
      .filter((s: { c: CodeChunk; score: number }) => s.score > 0)
      .sort((a: { c: CodeChunk; score: number }, b: { c: CodeChunk; score: number }) => b.score - a.score)
      .slice(0, 6);
    const sources = Array.from(new Set(scored.map((s: { c: CodeChunk; score: number }) => s.c.filePath))) as string[];
    const answer = scored.map((s: { c: CodeChunk; score: number }) => `// ${s.c.filePath}:${s.c.start}\n${s.c.chunk}`).join('\n\n---\n\n');
    return { answer: answer || 'No matching code.', sources };
  }
}

// Singleton
export const memoryService = new MemoryService();
