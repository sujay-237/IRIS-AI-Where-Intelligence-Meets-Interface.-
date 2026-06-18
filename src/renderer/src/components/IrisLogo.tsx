import { motion } from 'framer-motion';
import logo from '../assets/logo.png';

interface IrisLogoProps {
  size?: number;
  pulsing?: boolean;
}

export function IrisLogo({ size = 32, pulsing = true }: IrisLogoProps) {
  return (
    <motion.img
      src={logo}
      alt="Zeno Logo"
      style={{ width: size, height: size, objectFit: 'contain' }}
      animate={pulsing ? { opacity: [0.8, 1, 0.8] } : {}}
      transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity }}
    />
  );
}
