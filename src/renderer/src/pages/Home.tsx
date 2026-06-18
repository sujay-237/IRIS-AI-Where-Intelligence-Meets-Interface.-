import { useState } from 'react';
import { motion } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';
import { ChatMessageView } from '../components/ChatMessage';
import { IrisLogo } from '../components/IrisLogo';

const suggestions = [
  { icon: '🌐', title: 'Open Chrome', prompt: 'Open Chrome browser' },
  { icon: '🌤️', title: 'Weather in Pune', prompt: 'What is the weather in Pune today?' },
  { icon: '📸', title: 'Screenshot', prompt: 'Take a screenshot' },
  { icon: '💾', title: 'Remember this', prompt: 'Remember that my favorite color is emerald green' },
  { icon: '🔍', title: 'Research LanceDB', prompt: 'Research the topic: how does LanceDB work?' },
  { icon: '📈', title: 'Apple stock', prompt: 'What is the stock price of Apple?' },
  { icon: '📁', title: 'Open VS Code', prompt: 'Open VS Code' },
  { icon: '🔊', title: 'Set volume', prompt: 'Set my volume to 50' },
  { icon: '🌐', title: 'Search web', prompt: 'Search Google for best Electron tutorials' },
  { icon: '📝', title: 'Save a note', prompt: 'Save a note: Meeting tomorrow at 3pm' },
  { icon: '🧠', title: 'Recall memory', prompt: 'What do you remember about me?' },
  { icon: '🔒', title: 'Lock screen', prompt: 'Lock my screen' },
];

export function HomePage() {
  const messages = useIrisStore((s) => s.messages);
  const isProcessing = useIrisStore((s) => s.isProcessing);
  const streamText = useIrisStore((s) => s.streamText);
  const streamId = useIrisStore((s) => s.streamId);
  const setPage = useIrisStore((s) => s.setPage);
  const addMessage = useIrisStore((s) => s.addMessage);
  const setProcessing = useIrisStore((s) => s.setProcessing);
  const pushCommand = useIrisStore((s) => s.pushCommand);

  const onSuggestionClick = async (prompt: string) => {
    if (isProcessing) return;
    const sid = `s_${Date.now()}`;
    addMessage({
      id: sid + '_user',
      role: 'user',
      content: prompt,
      timestamp: Date.now(),
    });
    pushCommand(prompt);
    setProcessing(true);
    try {
      const history = useIrisStore.getState().messages.slice(0, -1);
      await window.electron.invoke('ai-chat', {
        message: prompt,
        history,
        streamId: sid,
      });
    } catch (e) {
      // notifications handled elsewhere
    }
  };

  const isEmpty = messages.length === 0 && !isProcessing;

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Scan line overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          zIndex: 1,
        }}
      >
        <motion.div
          initial={{ y: '-10%', opacity: 0 }}
          animate={{ y: '120vh', opacity: [0, 0.5, 0] }}
          transition={{
            duration: 5,
            repeat: Infinity,
            ease: 'linear',
            repeatDelay: 2,
          }}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: 2,
            background: 'linear-gradient(to bottom, transparent, #00ff88, transparent)',
            boxShadow: '0 0 12px #00ff88',
          }}
        />
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {isEmpty ? (
          <WelcomeView onPick={onSuggestionClick} onSettings={() => setPage('settings')} />
        ) : (
          <div style={{ maxWidth: 880, margin: '0 auto', paddingTop: 16, paddingBottom: 16 }}>
            {messages.map((m) => (
              <ChatMessageView key={m.id} message={m} />
            ))}
            {isProcessing && streamText && streamId && (
              <ChatMessageView
                message={{
                  id: streamId + '_stream',
                  role: 'assistant',
                  content: '',
                  timestamp: Date.now(),
                }}
                isStreaming
                streamText={streamText}
              />
            )}
            {isProcessing && !streamText && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: '12px 24px',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, #00ff8822, #00ff8811)',
                    border: '1px solid rgba(0, 255, 136, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#00ff88',
                  }}
                >
                  <IrisLogo size={20} pulsing />
                </div>
                <TypingDots />
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            delay: i * 0.15,
          }}
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: '#00ff88',
            boxShadow: '0 0 6px #00ff88',
          }}
        />
      ))}
    </div>
  );
}

function WelcomeView({
  onPick,
  onSettings,
}: {
  onPick: (p: string) => void;
  onSettings: () => void;
}) {
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 24px',
        textAlign: 'center',
        position: 'relative',
      }}
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'backOut' }}
        style={{ marginBottom: 24 }}
      >
        <IrisLogo size={88} />
      </motion.div>

      <motion.h1
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        style={{
          margin: 0,
          fontSize: 42,
          fontWeight: 800,
          letterSpacing: 8,
          color: '#00ff88',
          textShadow: '0 0 24px rgba(0, 255, 136, 0.7), 0 0 60px rgba(0, 255, 136, 0.3)',
        }}
      >
        ZENO
      </motion.h1>

      <motion.p
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.5 }}
        style={{
          margin: '8px 0 4px',
          fontSize: 11,
          color: '#6b7a99',
          letterSpacing: 6,
        }}
      >
        POWERED BY CURIOSITY. DRIVEN BY INFINITY.
      </motion.p>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        style={{
          display: 'flex',
          gap: 16,
          alignItems: 'center',
          margin: '24px 0 8px',
          fontSize: 11,
          color: '#a3b1c6',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <Status label="GEMINI 2.5 PRO" ok />
        <Divider />
        <Status label="GROQ" ok />
        <Divider />
        <Status label="OLLAMA" ok />
      </motion.div>

      <motion.p
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.65, duration: 0.5 }}
        style={{
          maxWidth: 540,
          margin: '20px 0 36px',
          fontSize: 14,
          color: '#a3b1c6',
          lineHeight: 1.7,
        }}
      >
        Your desktop AI assistant with full system control. Ask me to open apps, write code,
        search the web, take screenshots, run commands, save memories — or just chat.
      </motion.p>

      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 10,
          maxWidth: 760,
          width: '100%',
        }}
      >
        {suggestions.map((s, i) => (
          <motion.button
            key={s.title}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onPick(s.prompt)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 + i * 0.04, duration: 0.3 }}
            style={{
              padding: '12px 14px',
              borderRadius: 10,
              background: 'rgba(15, 22, 38, 0.6)',
              border: '1px solid rgba(0, 255, 136, 0.12)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              textAlign: 'left',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(0, 255, 136, 0.4)';
              e.currentTarget.style.boxShadow = '0 0 16px rgba(0, 255, 136, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(0, 255, 136, 0.12)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <span style={{ fontSize: 18 }}>{s.icon}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, color: '#fff', fontWeight: 600 }}>{s.title}</div>
              <div
                style={{
                  fontSize: 10.5,
                  color: '#6b7a99',
                  marginTop: 2,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {s.prompt}
              </div>
            </div>
          </motion.button>
        ))}
      </motion.div>

      {!localStorage.getItem('iris-welcomed') && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          onClick={onSettings}
          style={{
            marginTop: 24,
            padding: '10px 18px',
            background: 'transparent',
            border: '1px solid rgba(0, 212, 255, 0.4)',
            color: '#00d4ff',
            borderRadius: 8,
            fontSize: 12,
          }}
        >
          ⚙ Configure API keys in Settings →
        </motion.button>
      )}
    </div>
  );
}

function Status({ label, ok }: { label: string; ok: boolean }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <motion.span
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: ok ? '#00ff88' : '#6b7a99',
          boxShadow: ok ? '0 0 6px #00ff88' : 'none',
        }}
      />
      {label}
    </span>
  );
}

function Divider() {
  return <span style={{ color: '#1f2a44' }}>·</span>;
}
