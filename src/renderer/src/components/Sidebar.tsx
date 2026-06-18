import { motion, AnimatePresence } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';
import { IrisLogo } from './IrisLogo';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  { id: 'home', label: 'Home', icon: 'home' as const },
  { id: 'memory', label: 'Memory', icon: 'brain' as const },
  { id: 'settings', label: 'Settings', icon: 'cog' as const },
];

function NavIcon({ name, active }: { name: 'home' | 'brain' | 'cog'; active: boolean }) {
  const stroke = active ? '#00e5ff' : '#7dd3fc';
  if (name === 'home')
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={stroke} strokeWidth="2">
        <path d="M3 12L12 4l9 8" />
        <path d="M5 10v10h14V10" />
      </svg>
    );
  if (name === 'brain')
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={stroke} strokeWidth="2">
        <path d="M12 4v16" />
        <path d="M8 8a3 3 0 0 0-3 3v2a3 3 0 0 0 1 5.2V20h3" />
        <path d="M16 8a3 3 0 0 1 3 3v2a3 3 0 0 1-1 5.2V20h-3" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={stroke} strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
    </svg>
  );
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const currentPage = useIrisStore((s) => s.currentPage);
  const setPage = useIrisStore((s) => s.setPage);
  const isProcessing = useIrisStore((s) => s.isProcessing);
  const activeProvider = useIrisStore((s) => s.settings.activeProvider);
  const ollamaEnabled = useIrisStore((s) => s.settings.ollamaEnabled);
  const groqKey = useIrisStore((s) => s.settings.groqApiKey);
  const geminiKey = useIrisStore((s) => s.settings.geminiApiKey);

  const sessions = useIrisStore((s) => s.sessions);
  const activeSessionId = useIrisStore((s) => s.activeSessionId);
  const createNewSession = useIrisStore((s) => s.createNewSession);
  const switchSession = useIrisStore((s) => s.switchSession);
  const deleteSession = useIrisStore((s) => s.deleteSession);

  const active = ollamaEnabled ? 'ollama' : activeProvider;
  const providerColor =
    active === 'gemini' ? '#4285f4' : active === 'groq' ? '#f55036' : '#facc15';
  const providerLabel =
    active === 'gemini' ? 'Gemini' : active === 'groq' ? 'Groq' : 'Ollama';
  const providerReady =
    active === 'ollama' || active === 'gemini' ? !!geminiKey : active === 'groq' ? !!groqKey : false;

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 70 : 260 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="hud-panel no-drag"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        margin: '20px 0 20px 20px',
        borderRadius: 8,
        borderRight: '1px solid rgba(0, 229, 255, 0.2)',
        position: 'relative',
        overflow: 'hidden',
        zIndex: 20
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: collapsed ? '16px 12px' : '16px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          borderBottom: '1px solid rgba(0, 229, 255, 0.2)',
        }}
      >
        <IrisLogo size={collapsed ? 28 : 32} pulsing={!isProcessing} />
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 16,
                  letterSpacing: 2,
                  color: '#00e5ff',
                  textShadow: '0 0 8px rgba(0,229,255,0.6)'
                }}
              >
                S.H.I.E.L.D
              </div>
              <div style={{ fontSize: 9, color: '#7dd3fc', letterSpacing: 1, marginTop: 2 }}>
                OS SYS
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {navItems.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <motion.button
              key={item.id}
              whileHover={{ x: collapsed ? 0 : 4 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setPage(item.id as any)}
              className={isActive ? 'hud-angled-button' : ''}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: collapsed ? '10px 12px' : '10px 14px',
                margin: '2px 0',
                background: isActive ? 'transparent' : 'rgba(0, 229, 255, 0.02)',
                color: isActive ? '#fff' : '#7dd3fc',
                transition: 'all 0.2s ease',
                justifyContent: collapsed ? 'center' : 'flex-start',
                borderLeft: isActive ? 'none' : '3px solid transparent',
              }}
            >
              <NavIcon name={item.icon} active={isActive} />
              {!collapsed && (
                <span style={{ fontSize: 13, fontWeight: isActive ? 600 : 400 }}>{item.label}</span>
              )}
            </motion.button>
          );
        })}
      </nav>

      {/* Chats Section */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {!collapsed && sessions.length > 0 && (
          <div style={{ fontSize: 10, color: '#7dd3fc', letterSpacing: 1, padding: '8px 6px 4px' }}>DATA LOGS</div>
        )}
        
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={createNewSession}
          className="hud-angled-button"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            gap: 8,
            padding: collapsed ? '8px' : '8px 12px',
            background: 'rgba(0, 229, 255, 0.1)',
            border: '1px dashed rgba(0, 229, 255, 0.3)',
            color: '#00e5ff',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 8,
          }}
          title="New Record"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          {!collapsed && <span>New Record</span>}
        </motion.button>

        {sessions.map((session) => {
          const isActive = activeSessionId === session.id;
          return (
            <div
              key={session.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: collapsed ? '8px' : '8px 12px',
                borderRadius: 8,
                background: isActive ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
                cursor: 'pointer',
              }}
              onClick={() => {
                 setPage('home');
                 switchSession(session.id);
              }}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke={isActive ? '#00e5ff' : '#7dd3fc'} strokeWidth="2" style={{ flexShrink: 0 }}>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              {!collapsed && (
                <span style={{ fontSize: 12, color: isActive ? '#fff' : '#7dd3fc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
                  {session.title || 'Data Record'}
                </span>
              )}
              {!collapsed && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSession(session.id);
                  }}
                  style={{ background: 'transparent', border: 'none', color: '#ff5577', cursor: 'pointer', padding: 2, display: 'flex' }}
                  title="Delete Chat"
                >
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Provider badge */}
      {!collapsed && (
        <div
          style={{
            padding: '10px 14px',
            borderTop: '1px solid rgba(0, 229, 255, 0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <motion.div
            animate={
              isProcessing
                ? { scale: [1, 1.3, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.8, repeat: isProcessing ? Infinity : 0 }}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: providerReady ? providerColor : '#ff5577',
              boxShadow: providerReady ? `0 0 8px ${providerColor}` : '0 0 8px #ff5577',
            }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, color: '#7dd3fc', letterSpacing: 1 }}>AI CORE</div>
            <div style={{ fontSize: 12, color: '#fff', fontWeight: 600 }}>{providerLabel}</div>
          </div>
          <div style={{ fontSize: 10, color: isProcessing ? '#facc15' : '#00e5ff' }}>
            {isProcessing ? 'PROC' : 'ONLN'}
          </div>
        </div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="no-drag"
        style={{
          padding: '12px',
          borderTop: '1px solid rgba(0, 255, 136, 0.08)',
          color: '#6b7a99',
          display: 'flex',
          justifyContent: collapsed ? 'center' : 'flex-end',
          alignItems: 'center',
        }}
      >
        <motion.div animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.3 }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </motion.div>
      </button>
    </motion.aside>
  );
}
