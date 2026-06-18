import { motion } from 'framer-motion';

interface IrisLogoProps {
  size?: number;
  pulsing?: boolean;
}

export function IrisLogo({ size = 32, pulsing = true }: IrisLogoProps) {
  return (
    <motion.div
      style={{ width: size, height: size, position: 'relative', display: 'inline-block' }}
      animate={pulsing ? { rotate: 360 } : {}}
      transition={{ duration: 14, ease: 'linear', repeat: Infinity }}
    >
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <defs>
          <radialGradient id="irisGlow" cx="50%" cy="50%">
            <stop offset="0%" stopColor="#00ff88" stopOpacity="0.5" />
            <stop offset="60%" stopColor="#00ff88" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#00ff88" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="irisRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00ff88" />
            <stop offset="50%" stopColor="#00d4ff" />
            <stop offset="100%" stopColor="#00ff88" />
          </linearGradient>
        </defs>
        {/* Outer glow */}
        <circle cx="32" cy="32" r="30" fill="url(#irisGlow)" />
        {/* Outer ring */}
        <circle
          cx="32"
          cy="32"
          r="26"
          fill="none"
          stroke="url(#irisRing)"
          strokeWidth="1.5"
          opacity="0.7"
        />
        {/* Inner ring */}
        <circle cx="32" cy="32" r="18" fill="none" stroke="#00ff88" strokeWidth="1.5" opacity="0.85" />
        {/* Pupil */}
        <circle cx="32" cy="32" r="8" fill="#0a0e1a" stroke="#00ff88" strokeWidth="1.5" />
        {/* Highlight */}
        <circle cx="29" cy="29" r="2" fill="#00ff88" opacity="0.8" />
        {/* Iris lines */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 360) / 12;
          return (
            <line
              key={i}
              x1="32"
              y1="32"
              x2="32"
              y2="14"
              stroke="#00ff88"
              strokeWidth="1"
              opacity="0.5"
              transform={`rotate(${angle} 32 32)`}
            />
          );
        })}
      </svg>
    </motion.div>
  );
}
