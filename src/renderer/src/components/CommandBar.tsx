import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';

export function CommandBar() {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const isProcessing = useIrisStore((s) => s.isProcessing);
  const isListening = useIrisStore((s) => s.isListening);
  const setListening = useIrisStore((s) => s.setListening);
  const setInterimTranscript = useIrisStore((s) => s.setInterimTranscript);
  const addMessage = useIrisStore((s) => s.addMessage);
  const setProcessing = useIrisStore((s) => s.setProcessing);
  const addNotification = useIrisStore((s) => s.addNotification);
  const pushCommand = useIrisStore((s) => s.pushCommand);
  const prevCommand = useIrisStore((s) => s.prevCommand);
  const nextCommand = useIrisStore((s) => s.nextCommand);

  const handleSubmit = async () => {
    const msg = text.trim();
    if (!msg || isProcessing) return;

    const streamId = `s_${Date.now()}`;
    addMessage({
      id: streamId + '_user',
      role: 'user',
      content: msg,
      timestamp: Date.now(),
    });
    pushCommand(msg);
    setText('');
    setProcessing(true);

    try {
      const messages = useIrisStore.getState().messages.slice(0, -1); // exclude the just-added user
      await window.electron.invoke('ai-chat', {
        message: msg,
        history: messages,
        streamId,
      });
    } catch (e) {
      addNotification((e as Error).message || 'AI request failed', 'error');
      setProcessing(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const cmd = prevCommand();
      if (cmd !== null) setText(cmd);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const cmd = nextCommand();
      if (cmd !== null) setText(cmd);
    }
  };

  const toggleMic = () => {
    window.dispatchEvent(new CustomEvent('toggle-mic'));
  };

  // Voice Output (TTS)
  const voiceEnabled = useIrisStore((s) => s.voiceEnabled);
  const setVoiceEnabled = useIrisStore((s) => s.setVoiceEnabled);
  const messages = useIrisStore((s) => s.messages);
  const prevMessagesLength = useRef(messages.length);

  useEffect(() => {
    if (!voiceEnabled || isProcessing) return;
    
    // Check if a new message was added and it's from the assistant
    if (messages.length > prevMessagesLength.current) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role === 'assistant') {
        window.speechSynthesis.cancel();
        // Remove markdown and code blocks for speech
        let cleanText = lastMsg.content.replace(/```[\s\S]*?```/g, ' [Code Block] ');
        cleanText = cleanText.replace(/[*_~`#]/g, '');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
      }
    }
    prevMessagesLength.current = messages.length;
  }, [messages, isProcessing, voiceEnabled]);

  const toggleSpeaker = () => {
    setVoiceEnabled(!voiceEnabled);
    if (voiceEnabled) {
      window.speechSynthesis.cancel(); // Stop speaking immediately if disabled
    }
  };

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      style={{
        padding: '12px 24px 20px',
        background: 'linear-gradient(to top, rgba(10, 14, 26, 1) 60%, rgba(10, 14, 26, 0.7) 100%)',
      }}
    >
      <div
        className="iris-glass"
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 8,
          padding: '8px 8px 8px 16px',
          borderRadius: 14,
          border: '1px solid rgba(0, 255, 136, 0.18)',
          boxShadow: isProcessing
            ? '0 0 24px rgba(0, 255, 136, 0.25), inset 0 0 12px rgba(0, 255, 136, 0.04)'
            : '0 0 12px rgba(0, 255, 136, 0.08)',
          transition: 'box-shadow 0.3s ease',
        }}
      >
        {/* Status indicator */}
        <motion.div
          animate={
            isProcessing
              ? { scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }
              : { scale: 1, opacity: 0.6 }
          }
          transition={{ duration: 1.4, repeat: isProcessing ? Infinity : 0 }}
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#00ff88',
            marginBottom: 14,
            flexShrink: 0,
          }}
        />

        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
          placeholder={isProcessing ? 'ZENO is thinking...' : 'Ask ZENO anything or give a command...'}
          rows={1}
          disabled={isProcessing}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#e6edf3',
            fontSize: 14,
            lineHeight: 1.5,
            resize: 'none',
            padding: '8px 4px',
            maxHeight: 140,
            fontFamily: 'inherit',
          }}
          onInput={(e) => {
            const target = e.currentTarget;
            target.style.height = 'auto';
            target.style.height = Math.min(target.scrollHeight, 140) + 'px';
          }}
        />

        {/* Mic */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={toggleMic}
          className="no-drag"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: isListening ? 'rgba(250, 204, 21, 0.15)' : 'rgba(0, 255, 136, 0.06)',
            border: '1px solid rgba(0, 255, 136, 0.18)',
            color: isListening ? '#facc15' : '#6b7a99',
            marginBottom: 2,
            position: 'relative',
          }}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8" />
          </svg>
          <AnimatePresence>
            {isListening && (
              <motion.div
                initial={{ scale: 1, opacity: 0.6 }}
                animate={{ scale: 1.6, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1, repeat: Infinity }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 10,
                  border: '1px solid #facc15',
                  pointerEvents: 'none',
                }}
              />
            )}
          </AnimatePresence>
        </motion.button>

        {/* Speaker Toggle */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={toggleSpeaker}
          className="no-drag"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: voiceEnabled ? 'rgba(0, 212, 255, 0.15)' : 'rgba(0, 255, 136, 0.06)',
            border: '1px solid rgba(0, 212, 255, 0.18)',
            color: voiceEnabled ? '#00d4ff' : '#6b7a99',
            marginBottom: 2,
            transition: 'all 0.2s ease',
          }}
          title={voiceEnabled ? 'Mute voice responses' : 'Enable voice responses'}
        >
          {voiceEnabled ? (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          )}
        </motion.button>

        {/* Send */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={handleSubmit}
          disabled={!text.trim() || isProcessing}
          className="no-drag"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: text.trim() && !isProcessing ? '#00ff88' : 'rgba(0, 255, 136, 0.1)',
            color: text.trim() && !isProcessing ? '#0a0e1a' : '#6b7a99',
            marginBottom: 2,
            boxShadow: text.trim() && !isProcessing ? '0 0 14px rgba(0, 255, 136, 0.5)' : 'none',
            transition: 'all 0.2s ease',
            cursor: text.trim() && !isProcessing ? 'pointer' : 'not-allowed',
          }}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12l14-7-7 14-2-6z" />
          </svg>
        </motion.button>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 8px 0',
          fontSize: 10,
          color: '#6b7a99',
          letterSpacing: 0.5,
        }}
      >
        <span>
          <kbd style={kbdStyle}>Enter</kbd> send · <kbd style={kbdStyle}>↑↓</kbd> history
        </span>
        <span>ZENO · v1.0</span>
      </div>
    </motion.div>
  );
}

const kbdStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '1px 5px',
  borderRadius: 4,
  background: 'rgba(0, 255, 136, 0.08)',
  border: '1px solid rgba(0, 255, 136, 0.18)',
  color: '#a3b1c6',
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
};
