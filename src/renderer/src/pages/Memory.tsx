import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';
import type { MemoryItem, NoteItem } from '../../../shared/ipc-types';

export function MemoryPage() {
  const addNotification = useIrisStore((s) => s.addNotification);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [selectedNote, setSelectedNote] = useState<NoteItem | null>(null);
  const [indexing, setIndexing] = useState(false);

  const loadMemories = async () => {
    const r = await window.electron.invoke('get-memory', {});
    setMemories((r as any).items || []);
  };

  const loadNotes = async () => {
    const r = await window.electron.invoke('get-notes');
    setNotes((r as any).notes || []);
  };

  useEffect(() => {
    loadMemories();
    loadNotes();
  }, []);

  const search = async () => {
    setSearching(true);
    const r = await window.electron.invoke('get-memory', { query });
    setMemories((r as any).items || []);
    setSearching(false);
  };

  const onIndexFolder = async () => {
    const r = await window.electron.invoke('dialog-open-folder');
    const path = (r as any).path;
    if (!path) return;
    setIndexing(true);
    try {
      const idx = await window.electron.invoke('index-folder', { path });
      addNotification(`Indexed ${(idx as any).count} code chunks from ${path}`, 'success');
    } finally {
      setIndexing(false);
    }
  };

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '32px 48px 80px',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ maxWidth: 1100, margin: '0 auto' }}
      >
        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: '#00ff88',
            letterSpacing: 4,
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            textShadow: '0 0 16px rgba(0, 255, 136, 0.4)',
          }}
        >
          <span>🧠</span>
          MEMORY CORE
        </h1>
        <p style={{ color: '#6b7a99', fontSize: 12, letterSpacing: 2, margin: '4px 0 24px' }}>
          FACTS YOU HAVE TAUGHT ZENO TO REMEMBER
        </p>

        {/* Search */}
        <div
          className="iris-glass"
          style={{
            display: 'flex',
            gap: 8,
            padding: '6px 6px 6px 16px',
            borderRadius: 12,
            marginBottom: 24,
            border: '1px solid rgba(0, 255, 136, 0.18)',
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            placeholder="Search your memories..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#e6edf3',
              fontSize: 13,
              padding: '8px 4px',
              fontFamily: 'var(--font-mono)',
            }}
          />
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={search}
            disabled={searching}
            style={{
              padding: '8px 16px',
              background: '#00ff88',
              color: '#0a0e1a',
              fontWeight: 700,
              borderRadius: 8,
              fontSize: 12,
              boxShadow: '0 0 12px rgba(0, 255, 136, 0.3)',
            }}
          >
            {searching ? 'Searching...' : 'Search'}
          </motion.button>
        </div>

        {/* Memory grid */}
        <Section
          title={`Memories (${memories.length})`}
          action={
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={onIndexFolder}
              disabled={indexing}
              style={{
                padding: '8px 14px',
                background: 'rgba(0, 212, 255, 0.1)',
                border: '1px solid rgba(0, 212, 255, 0.3)',
                borderRadius: 8,
                color: '#00d4ff',
                fontSize: 11,
                letterSpacing: 1,
              }}
            >
              {indexing ? 'Indexing...' : '📂 Index a Codebase'}
            </motion.button>
          }
        >
          {memories.length === 0 ? (
            <EmptyState
              icon="🧠"
              title="No memories yet"
              text="Ask ZENO to remember something. Try: 'Remember that I prefer dark mode.'"
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
              {memories.map((m, i) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.3 }}
                  whileHover={{ y: -2, boxShadow: '0 0 18px rgba(0, 255, 136, 0.15)' }}
                  style={{
                    background: 'rgba(15, 22, 38, 0.7)',
                    border: '1px solid rgba(0, 255, 136, 0.12)',
                    borderRadius: 10,
                    padding: 14,
                    backdropFilter: 'blur(8px)',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      color: '#00ff88',
                      letterSpacing: 1,
                      textTransform: 'uppercase',
                      fontWeight: 700,
                      marginBottom: 6,
                    }}
                  >
                    {m.key}
                  </div>
                  <div style={{ fontSize: 13, color: '#e6edf3', lineHeight: 1.5 }}>{m.value}</div>
                  <div style={{ fontSize: 10, color: '#6b7a99', marginTop: 10 }}>
                    {new Date(m.timestamp).toLocaleString()}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </Section>

        {/* Notes */}
        <Section title={`Notes (${notes.length})`}>
          {notes.length === 0 ? (
            <EmptyState
              icon="📝"
              title="No notes yet"
              text="Ask ZENO to save a note. Try: 'Save a note: Meeting tomorrow at 3pm'."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {notes.map((n, i) => (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  whileHover={{ x: 4 }}
                  onClick={() => setSelectedNote(n)}
                  style={{
                    background: 'rgba(15, 22, 38, 0.7)',
                    border: '1px solid rgba(0, 255, 136, 0.12)',
                    borderRadius: 10,
                    padding: 14,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <span style={{ fontSize: 20 }}>📝</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, color: '#fff', fontWeight: 600 }}>{n.title}</div>
                    <div
                      style={{
                        fontSize: 11,
                        color: '#6b7a99',
                        marginTop: 2,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {n.preview}
                    </div>
                  </div>
                  <div style={{ fontSize: 10, color: '#6b7a99', textAlign: 'right' }}>
                    {new Date(n.created).toLocaleDateString()}
                    <div style={{ color: '#00ff88', marginTop: 2 }}>View →</div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </Section>
      </motion.div>

      {/* Note modal */}
      <AnimatePresence>
        {selectedNote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedNote(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2000,
              padding: 24,
            }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="iris-glass"
              style={{
                width: '100%',
                maxWidth: 640,
                maxHeight: '80vh',
                overflow: 'auto',
                padding: 28,
                borderRadius: 16,
                border: '1px solid rgba(0, 255, 136, 0.25)',
                boxShadow: '0 0 32px rgba(0, 255, 136, 0.2)',
              }}
            >
              <h2
                style={{
                  margin: '0 0 12px',
                  color: '#facc15',
                  fontSize: 18,
                  letterSpacing: 1,
                }}
              >
                📝 {selectedNote.title}
              </h2>
              <div style={{ fontSize: 10, color: '#6b7a99', marginBottom: 18 }}>
                Saved {new Date(selectedNote.created).toLocaleString()} · {selectedNote.path}
              </div>
              <pre
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 13,
                  color: '#e6edf3',
                  lineHeight: 1.7,
                  whiteSpace: 'pre-wrap',
                  margin: 0,
                }}
              >
                {selectedNote.content || selectedNote.preview}
              </pre>
              <button
                onClick={() => setSelectedNote(null)}
                style={{
                  marginTop: 20,
                  padding: '8px 16px',
                  background: '#00ff88',
                  color: '#0a0e1a',
                  fontWeight: 700,
                  borderRadius: 8,
                  fontSize: 12,
                  letterSpacing: 1,
                }}
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div style={{ marginBottom: 36 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <h2
          style={{
            fontSize: 13,
            letterSpacing: 2,
            color: '#00d4ff',
            margin: 0,
          }}
        >
          {title}
        </h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function EmptyState({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '48px 24px',
        background: 'rgba(15, 22, 38, 0.4)',
        borderRadius: 12,
        border: '1px dashed rgba(0, 255, 136, 0.15)',
      }}
    >
      <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.6 }}>{icon}</div>
      <div style={{ fontSize: 14, color: '#e6edf3', fontWeight: 600, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 12, color: '#6b7a99' }}>{text}</div>
    </div>
  );
}
