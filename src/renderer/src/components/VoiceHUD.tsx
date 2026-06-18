import { motion, AnimatePresence } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';

export function VoiceHUD() {
  const isListening = useIrisStore((s) => s.isListening);
  const interimTranscript = useIrisStore((s) => s.interimTranscript);

  if (!isListening) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
        animate={{ opacity: 1, backdropFilter: 'blur(12px)' }}
        exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
        transition={{ duration: 0.3 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999, // Extremely high to be above everything else
          background: 'rgba(10, 14, 26, 0.75)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'auto',
        }}
        onClick={() => window.dispatchEvent(new Event('toggle-mic'))} // Click anywhere to close
      >
        <motion.div
          initial={{ scale: 0.8, y: 30 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.8, y: 30 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            maxWidth: '80%',
          }}
          onClick={(e) => e.stopPropagation()} // Prevent clicking inner content from closing
        >
          {/* Audio Visualizer Waves */}
          <div style={{ display: 'flex', gap: 6, height: 80, alignItems: 'center', marginBottom: 40 }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <motion.div
                key={i}
                animate={{
                  height: [20, Math.random() * 60 + 40, 20],
                }}
                transition={{
                  duration: 0.6,
                  repeat: Infinity,
                  delay: i * 0.1,
                  ease: 'easeInOut'
                }}
                style={{
                  width: 8,
                  borderRadius: 4,
                  background: 'linear-gradient(to top, #facc15, #ffcc00)',
                  boxShadow: '0 0 15px rgba(250, 204, 21, 0.6)',
                }}
              />
            ))}
          </div>

          <motion.div
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              color: '#facc15',
              fontSize: 14,
              letterSpacing: 4,
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              marginBottom: 16,
              textTransform: 'uppercase',
            }}
          >
            Listening to Operator
          </motion.div>

          {/* Live Transcript */}
          <div
            style={{
              fontSize: 32,
              color: '#fff',
              fontWeight: 500,
              textAlign: 'center',
              lineHeight: 1.4,
              minHeight: 100,
              maxWidth: 800,
              textShadow: '0 0 20px rgba(255,255,255,0.4)'
            }}
          >
            {interimTranscript || <span style={{ color: 'rgba(255,255,255,0.3)' }}>Speak now...</span>}
          </div>
          
          <div style={{ marginTop: 40, fontSize: 12, color: 'rgba(255,255,255,0.3)', letterSpacing: 1 }}>
            Click anywhere to cancel
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
