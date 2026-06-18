import { motion, AnimatePresence } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';

export function NotificationStack() {
  const notifications = useIrisStore((s) => s.notifications);
  const remove = useIrisStore((s) => s.removeNotification);

  const colors = {
    info: { bg: 'rgba(0, 212, 255, 0.12)', border: '#00d4ff', text: '#00d4ff' },
    success: { bg: 'rgba(0, 255, 136, 0.12)', border: '#00ff88', text: '#00ff88' },
    error: { bg: 'rgba(255, 85, 119, 0.12)', border: '#ff5577', text: '#ff5577' },
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 50,
        right: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        zIndex: 1000,
        pointerEvents: 'none',
      }}
    >
      <AnimatePresence>
        {notifications.slice(-5).map((n) => {
          const c = colors[n.type];
          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 60, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.95 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              onClick={() => remove(n.id)}
              style={{
                pointerEvents: 'auto',
                padding: '10px 16px',
                borderRadius: 10,
                background: c.bg,
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: `1px solid ${c.border}55`,
                color: c.text,
                fontSize: 12.5,
                fontWeight: 500,
                cursor: 'pointer',
                boxShadow: `0 0 18px ${c.border}33`,
                maxWidth: 360,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: c.border,
                    boxShadow: `0 0 6px ${c.border}`,
                  }}
                />
                {n.text}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
