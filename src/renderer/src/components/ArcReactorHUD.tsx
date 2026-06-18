import { motion } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';

export function ArcReactorHUD() {
  const isListening = useIrisStore((s) => s.isListening);
  const coreColor = isListening ? '#facc15' : '#00e5ff';
  const coreGlow = isListening ? '#facc15' : '#00e5ff';
  const glowShadow = isListening ? 'rgba(250,204,21,0.8)' : 'rgba(0,229,255,0.4)';

  return (
    <div style={{
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%) scale(0.85)',
      width: 800,
      height: 800,
      pointerEvents: 'none',
      zIndex: 0,
    }}>
      <motion.svg 
        width="800" height="800" viewBox="0 0 800 800" 
        animate={{ scale: [0.98, 1.02, 0.98] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        style={{ filter: `drop-shadow(0 0 15px ${glowShadow})`, transition: 'filter 0.3s ease' }}
      >
        <defs>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={coreColor} stopOpacity="0.8" />
            <stop offset="40%" stopColor={coreColor} stopOpacity="0.4" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer Tech Ring (Static with ticks) */}
        <circle cx="400" cy="400" r="380" fill="none" stroke="rgba(0,229,255,0.15)" strokeWidth="2" />
        <circle cx="400" cy="400" r="370" fill="none" stroke="rgba(0,229,255,0.3)" strokeWidth="8" strokeDasharray="4 20" />

        {/* Outer Rotating Arcs */}
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: 'center' }}
        >
          <circle cx="400" cy="400" r="340" fill="none" stroke="rgba(0,229,255,0.2)" strokeWidth="1" />
          <path d="M 400 60 A 340 340 0 0 1 740 400" fill="none" stroke="rgba(0,229,255,0.5)" strokeWidth="6" />
          <path d="M 400 740 A 340 340 0 0 1 60 400" fill="none" stroke="rgba(0,229,255,0.5)" strokeWidth="6" />
        </motion.g>

        {/* Mid Rotating Ring (Reverse) with Tech Pie Slices */}
        <motion.g
          animate={{ rotate: -360 }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: 'center' }}
        >
          {/* Tech Pie Slices */}
          <path d="M 400 400 L 400 120 A 280 280 0 0 1 680 400 Z" fill="rgba(0,229,255,0.05)" stroke="#00e5ff" strokeWidth="2" />
          <path d="M 400 400 L 400 680 A 280 280 0 0 1 120 400 Z" fill="rgba(0,229,255,0.05)" stroke="#00e5ff" strokeWidth="2" />
          <circle cx="400" cy="400" r="280" fill="none" stroke="#00e5ff" strokeWidth="6" strokeDasharray="60 20 10 20" />
          <circle cx="400" cy="400" r="260" fill="none" stroke="rgba(0,229,255,0.4)" strokeWidth="2" />
          <circle cx="400" cy="400" r="245" fill="none" stroke="#0099cc" strokeWidth="15" strokeDasharray="4 8" />
        </motion.g>

        {/* Angled Tech Slices over the center (Static) */}
        <g stroke="#00e5ff" fill="none" strokeWidth="2" opacity="0.6">
          <path d="M 400 180 L 400 220" />
          <path d="M 400 580 L 400 620" />
          <path d="M 180 400 L 220 400" />
          <path d="M 580 400 L 620 400" />
        </g>

        {/* Iron Man Silhouette (SVG Path) */}
        <motion.g
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: 'center' }}
        >
          {/* A stylized geometric representation of the Iron Man suit upper body */}
          <path 
            d="M 330 460 L 330 340 L 350 300 L 370 290 L 390 290 L 410 270 L 390 250 L 370 250 L 350 220 L 370 200 L 430 200 L 450 220 L 430 250 L 410 250 L 390 270 L 410 290 L 430 290 L 450 300 L 470 340 L 470 460 Z" 
            fill="none" stroke="#00e5ff" strokeWidth="3" 
            transform="translate(-150, 0) scale(0.9)"
            style={{ filter: 'drop-shadow(0 0 8px #00e5ff)' }}
          />
          {/* Inner chest piece (Arc Reactor of the suit) */}
          <circle cx="210" cy="310" r="15" fill="#fff" style={{ filter: 'drop-shadow(0 0 10px #fff)' }} />
          <circle cx="210" cy="310" r="25" fill="none" stroke="#00e5ff" strokeWidth="2" />
        </motion.g>

        {/* Inner Tech Ring (Fast) */}
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: 'center' }}
        >
          <circle cx="400" cy="400" r="180" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" strokeDasharray="50 10" />
          <circle cx="400" cy="400" r="160" fill="none" stroke="#00e5ff" strokeWidth="4" />
        </motion.g>

        {/* Core Element & Mic Toggle Button */}
        <motion.g
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => window.dispatchEvent(new Event('toggle-mic'))}
          style={{ cursor: 'pointer', pointerEvents: 'auto', transformOrigin: '400px 400px' }}
        >
          <circle cx="400" cy="400" r="120" fill="url(#coreGlow)" />
          
          {/* Animated Inner Rings */}
          <motion.circle 
            cx="400" cy="400" r="110" 
            fill="none" 
            stroke={isListening ? coreColor : "rgba(255,255,255,0.8)"} 
            strokeWidth="2" 
            strokeDasharray="20 10"
            animate={{ strokeDashoffset: [0, -691.15] }} 
            transition={{ duration: 10, repeat: Infinity, ease: 'linear' }} 
          />
          
          <motion.circle 
            cx="400" cy="400" r="90" 
            fill="none" 
            stroke={coreColor} 
            strokeWidth="6" 
            strokeDasharray="10 10"
            animate={{ strokeDashoffset: [0, 565.48] }} 
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }} 
          />
          
          {/* Core Pulsing Ring */}
          <motion.circle 
            cx="400" cy="400" r="60" 
            fill="none" 
            stroke="#fff" 
            strokeWidth="4"
            strokeDasharray="20 10 5 10"
            animate={{ strokeDashoffset: [0, -376.99], scale: [0.9, 1.1, 0.9], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          />
          
          {/* Central Text */}
          <text x="400" y="405" fill="#fff" fontSize="20" fontFamily="var(--font-mono)" fontWeight="bold" textAnchor="middle" letterSpacing="4">
            {isListening ? "LISN" : "SYS"}
          </text>
        </motion.g>

        {/* Ambient Floating Particles around the reactor */}
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: 'center' }}
        >
          {Array.from({ length: 50 }).map((_, i) => {
            const angle = (i * 360) / 50 + Math.random() * 10;
            const radius = 200 + Math.random() * 180;
            const cx = 400 + Math.cos((angle * Math.PI) / 180) * radius;
            const cy = 400 + Math.sin((angle * Math.PI) / 180) * radius;
            const size = Math.random() * 2 + 1;
            return (
              <motion.circle
                key={i}
                cx={cx}
                cy={cy}
                r={size}
                fill="#00e5ff"
                animate={{ opacity: [0.1, 0.8, 0.1], scale: [0.8, 1.5, 0.8] }}
                transition={{ duration: Math.random() * 2 + 2, repeat: Infinity, delay: Math.random() * 2 }}
              />
            );
          })}
        </motion.g>
      </motion.svg>
    </div>
  );
}
