import { motion } from 'framer-motion';
import type { ChatMessage } from '../../../shared/ipc-types';

interface ChatMessageProps {
  message: ChatMessage;
  isStreaming?: boolean;
  streamText?: string;
}

function formatTime(t: number): string {
  const d = new Date(t);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function cleanText(text: string): string {
  if (!text) return text;
  return text.replace(/```(?:tool|json)?\s*\{[\s\S]*?\}\s*```/g, '\n_[⚙️ Executing system tool...]_');
}

export function ChatMessageView({ message, isStreaming, streamText }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const isTool = message.role === 'tool';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      style={{
        display: 'flex',
        gap: 12,
        padding: '12px 24px',
        alignItems: 'flex-start',
      }}
    >
      {/* Avatar */}
      <motion.div
        animate={
          isTool
            ? { boxShadow: ['0 0 4px #facc15', '0 0 16px #facc15', '0 0 4px #facc15'] }
            : {}
        }
        transition={{ duration: 1.4, repeat: isTool ? Infinity : 0 }}
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          background: isUser
            ? 'linear-gradient(135deg, #00d4ff22, #00d4ff11)'
            : isTool
            ? 'linear-gradient(135deg, #facc1522, #facc1511)'
            : 'linear-gradient(135deg, #00ff8822, #00ff8811)',
          border: `1px solid ${
            isUser ? 'rgba(0, 212, 255, 0.4)' : isTool ? 'rgba(250, 204, 21, 0.4)' : 'rgba(0, 255, 136, 0.4)'
          }`,
          color: isUser ? '#00d4ff' : isTool ? '#facc15' : '#00ff88',
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        {isUser ? 'YOU' : isTool ? '⚙' : 'ZENO'}
      </motion.div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: isUser ? '#00d4ff' : isTool ? '#facc15' : '#00ff88',
              letterSpacing: 0.5,
            }}
          >
            {isUser ? 'You' : isTool ? message.toolName || 'Tool' : 'ZENO'}
          </span>
          <span style={{ fontSize: 10, color: '#6b7a99' }}>{formatTime(message.timestamp)}</span>
        </div>

        <motion.div
          initial={{ opacity: 0.5 }}
          animate={{ opacity: 1 }}
          style={{
            fontSize: 13.5,
            lineHeight: 1.65,
            color: isTool ? '#facc15' : '#e6edf3',
            fontFamily: 'var(--font-mono)',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {isStreaming ? (
            <>
              {cleanText(streamText || '')}
              <motion.span
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.9, repeat: Infinity }}
                style={{ color: '#00ff88', marginLeft: 2 }}
              >
                ▊
              </motion.span>
            </>
          ) : (
            cleanText(message.content)
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
