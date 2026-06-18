import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface BootSequenceProps {
  onDone: () => void;
}

const matrixLines = [
  "KERNEL LOAD OK",
  "NEURAL LINK ESTABLISHED",
  "QUANTUM CPU: ONLINE",
  "MEMORY CORE: MOUNTED",
  "SYNAPSE ROUTING: NOMINAL",
  "INITIALIZING HUD OVERLAY",
  "SYS CHECK: PASS",
  "ARC REACTOR: SPOOLING UP"
];

export function BootSequence({ onDone }: BootSequenceProps) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    // Phase 1: Laser reveal (0 - 1500ms)
    // Phase 2: Matrix text (1500 - 3500ms)
    // Phase 3: Arc Reactor spool up (3500 - 6500ms)
    // Phase 4: Zoom to desktop (6500 - 8000ms)

    const t1 = setTimeout(() => setPhase(1), 1500);
    const t2 = setTimeout(() => setPhase(2), 3500);
    const t3 = setTimeout(() => setPhase(3), 6500);
    const t4 = setTimeout(() => {
      sessionStorage.setItem('iris-boot', 'done');
      onDone();
    }, 8000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={phase === 3 ? { opacity: 0, filter: 'brightness(3) blur(20px)', scale: 5 } : {}}
      transition={phase === 3 ? { duration: 1.5, ease: 'easeIn' } : {}}
      style={{
        position: 'fixed',
        inset: 0,
        background: '#04070f',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        perspective: 1000
      }}
    >
      {/* PHASE 0 & 1: Laser Reveal */}
      <AnimatePresence>
        {phase < 2 && (
          <motion.div
            initial={{ scaleX: 0, opacity: 0, height: 1 }}
            animate={{ scaleX: 1, opacity: [0, 1, 1, 0], height: [1, 2, 4, 1] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeInOut", times: [0, 0.4, 0.8, 1] }}
            style={{
              position: 'absolute',
              width: '100%',
              background: '#00ff88',
              boxShadow: '0 0 40px 10px #00ff88, 0 0 100px 20px #00d4ff',
            }}
          />
        )}
      </AnimatePresence>

      {/* PHASE 1 & 2: Matrix Text */}
      <AnimatePresence>
        {phase === 1 && (
          <div style={{ position: 'absolute', inset: 40, fontFamily: 'var(--font-mono)', color: '#00ff88', fontSize: 13, textShadow: '0 0 10px #00ff88', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {matrixLines.map((line, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20, filter: 'blur(10px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                transition={{ delay: i * 0.15 + 0.2, duration: 0.3 }}
              >
                {`> ${line} ... OK`}
              </motion.div>
            ))}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2 }}
              style={{ marginTop: 20, color: '#fff', fontSize: 18, fontWeight: 'bold' }}
            >
              ENGAGING MAIN SYSTEMS...
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PHASE 2 & 3: Arc Reactor */}
      <AnimatePresence>
        {phase >= 2 && (
          <motion.div
            initial={{ scale: 0, opacity: 0, rotateX: 60, rotateZ: -45 }}
            animate={{ scale: phase === 3 ? 10 : 1, opacity: 1, rotateX: 0, rotateZ: 0 }}
            transition={{ 
              scale: { duration: phase === 3 ? 1.5 : 2, ease: phase === 3 ? "easeIn" : "backOut" },
              rotateX: { duration: 2, ease: "easeOut" },
              rotateZ: { duration: 2, ease: "easeOut" }
            }}
            style={{ position: 'relative', width: 400, height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {/* Shockwave Rings */}
            <motion.div
              initial={{ scale: 0, opacity: 1, borderWidth: 20 }}
              animate={{ scale: 3, opacity: 0, borderWidth: 1 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: 'solid #00ff88', boxShadow: '0 0 50px #00ff88' }}
            />
            <motion.div
              initial={{ scale: 0, opacity: 1, borderWidth: 40 }}
              animate={{ scale: 4, opacity: 0, borderWidth: 1 }}
              transition={{ duration: 2, delay: 0.3, ease: "easeOut" }}
              style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: 'solid #00d4ff', boxShadow: '0 0 80px #00d4ff' }}
            />

            <svg viewBox="0 0 400 400" width={400} height={400} style={{ filter: 'drop-shadow(0 0 30px rgba(0,255,136,0.6))' }}>
              <defs>
                <radialGradient id="bootCoreGlow" cx="50%" cy="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="30%" stopColor="#00ff88" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#00d4ff" stopOpacity="0" />
                </radialGradient>
              </defs>
              
              {/* Outer Ring */}
              <motion.circle 
                cx="200" cy="200" r="180" 
                fill="none" stroke="#00ff88" strokeWidth="4"
                strokeDasharray="20 10"
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                style={{ transformOrigin: '200px 200px' }}
              />
              
              {/* Inner Triangle Nodes */}
              <motion.g
                animate={{ rotate: -360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                style={{ transformOrigin: '200px 200px' }}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <polygon 
                    key={i}
                    points="190,40 210,40 200,60"
                    fill="#00d4ff"
                    transform={`rotate(${i * 30} 200 200)`}
                  />
                ))}
              </motion.g>

              {/* Core Glow */}
              <motion.circle 
                cx="200" cy="200" r="80" 
                fill="url(#bootCoreGlow)"
                animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />

              {/* Center Ring */}
              <motion.circle 
                cx="200" cy="200" r="120" 
                fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="4 8"
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                style={{ transformOrigin: '200px 200px' }}
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Boot progress text overlaid */}
      <AnimatePresence>
        {phase === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            style={{ position: 'absolute', bottom: 60, color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 'bold', letterSpacing: 4, textShadow: '0 0 20px #00ff88' }}
          >
            SYSTEM ONLINE
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
