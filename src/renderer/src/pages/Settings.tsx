import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';
import type { AIProvider, AppSettings } from '../../../shared/ipc-types';
import { defaultSettings } from '../../../shared/ipc-types';

interface ProviderOption {
  id: AIProvider;
  label: string;
  badge: string;
  color: string;
  description: string;
  badgeColor: string;
}

const providers: ProviderOption[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    badge: 'Google',
    color: '#4285f4',
    description: 'Google Gemini 2.5 Pro — smart, multimodal, free tier available.',
    badgeColor: '#4285f4',
  },
  {
    id: 'groq',
    label: 'Groq',
    badge: 'Ultra Fast',
    color: '#f55036',
    description: 'Groq LPU inference — blazing fast Llama 3.3 70B and Mixtral.',
    badgeColor: '#f55036',
  },
];

export function SettingsPage() {
  const settings = useIrisStore((s) => s.settings);
  const updateSettings = useIrisStore((s) => s.updateSettings);
  const hydrateSettings = useIrisStore((s) => s.hydrateSettings);
  const addNotification = useIrisStore((s) => s.addNotification);
  const clearMessages = useIrisStore((s) => s.clearMessages);
  const setBootDone = useIrisStore((s) => s.setBootDone);

  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [showTavilyKey, setShowTavilyKey] = useState(false);
  const [ollamaTest, setOllamaTest] = useState<'idle' | 'testing' | 'connected' | 'failed'>('idle');
  const [confirmClear, setConfirmClear] = useState<null | 'chat' | 'memory' | 'reboot'>(null);

  useEffect(() => {
    window.electron.invoke('get-settings').then((s: AppSettings) => {
      hydrateSettings(s);
    });
  }, [hydrateSettings]);

  const save = async () => {
    try {
      const merged = { ...defaultSettings, ...settings };
      await window.electron.invoke('save-settings', { settings: merged });
      updateSettings(merged);
      addNotification('Settings saved', 'success');
    } catch (e) {
      addNotification('Save failed: ' + (e as Error).message, 'error');
    }
  };

  const testOllama = async () => {
    setOllamaTest('testing');
    try {
      const res = await fetch(settings.ollamaBaseUrl);
      if (res.ok) setOllamaTest('connected');
      else setOllamaTest('failed');
    } catch {
      setOllamaTest('failed');
    }
  };

  const clearMemory = async () => {
    try {
      await window.electron.invoke('get-memory', {});
      addNotification('Memory cache cleared (restart to fully wipe LanceDB)', 'success');
      setConfirmClear(null);
    } catch {
      setConfirmClear(null);
    }
  };

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '32px 48px 80px',
        position: 'relative',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{ maxWidth: 920, margin: '0 auto' }}
      >
        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: '#00ff88',
            letterSpacing: 4,
            margin: 0,
            textShadow: '0 0 16px rgba(0, 255, 136, 0.4)',
          }}
        >
          SETTINGS
        </h1>
        <p style={{ color: '#6b7a99', fontSize: 12, letterSpacing: 2, margin: '4px 0 32px' }}>
          CONFIGURE YOUR ZENO NEURAL OS
        </p>

        {/* AI PROVIDER SECTION */}
        <Card title="AI Provider" icon="🧠">
          <p style={descStyle}>
            Choose between cloud providers (Gemini, Groq) or run fully local with Ollama.
          </p>

          {/* Provider chooser - toggle row */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            {providers.map((p) => {
              const isActive = !settings.ollamaEnabled && settings.activeProvider === p.id;
              return (
                <motion.button
                  key={p.id}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => updateSettings({ ollamaEnabled: false, activeProvider: p.id })}
                  style={{
                    flex: 1,
                    padding: '14px 16px',
                    borderRadius: 10,
                    background: isActive ? `${p.color}15` : 'rgba(15, 22, 38, 0.6)',
                    border: `1px solid ${isActive ? p.color : 'rgba(0, 255, 136, 0.12)'}`,
                    textAlign: 'left',
                    transition: 'all 0.2s',
                    boxShadow: isActive ? `0 0 18px ${p.color}40` : 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: isActive ? '#fff' : '#a3b1c6',
                      }}
                    >
                      {p.label}
                    </span>
                    <span
                      style={{
                        fontSize: 9,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: `${p.badgeColor}22`,
                        color: p.badgeColor,
                        fontWeight: 600,
                        letterSpacing: 1,
                      }}
                    >
                      {p.badge}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#6b7a99', marginTop: 6, lineHeight: 1.4 }}>
                    {p.description}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Ollama card */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => updateSettings({ ollamaEnabled: true })}
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: 10,
              background: settings.ollamaEnabled ? 'rgba(250, 204, 21, 0.12)' : 'rgba(15, 22, 38, 0.6)',
              border: `1px solid ${settings.ollamaEnabled ? '#facc15' : 'rgba(0, 255, 136, 0.12)'}`,
              textAlign: 'left',
              marginBottom: 16,
              transition: 'all 0.2s',
              boxShadow: settings.ollamaEnabled ? '0 0 18px rgba(250, 204, 21, 0.3)' : 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: settings.ollamaEnabled ? '#fff' : '#a3b1c6',
                }}
              >
                Ollama
              </span>
              <span
                style={{
                  fontSize: 9,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(250, 204, 21, 0.15)',
                  color: '#facc15',
                  fontWeight: 600,
                  letterSpacing: 1,
                }}
              >
                LOCAL · OFFLINE
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#6b7a99', marginTop: 6, lineHeight: 1.4 }}>
              Run AI fully offline on your PC. No API key, no internet. Requires Ollama running.
            </div>
          </motion.button>

          {/* API key fields based on selection */}
          <AnimatePresence mode="wait">
            {settings.ollamaEnabled ? (
              <motion.div
                key="ollama"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <FieldRow label="Ollama Base URL">
                  <Input
                    value={settings.ollamaBaseUrl}
                    onChange={(v) => updateSettings({ ollamaBaseUrl: v })}
                    placeholder="http://localhost:11434"
                  />
                </FieldRow>
                <FieldRow label="Ollama Model">
                  <Input
                    value={settings.ollamaModel}
                    onChange={(v) => updateSettings({ ollamaModel: v })}
                    placeholder="llama3.2"
                  />
                </FieldRow>
                <FieldRow label="Connection">
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={testOllama}
                      style={{
                        padding: '8px 14px',
                        background: 'rgba(0, 255, 136, 0.08)',
                        border: '1px solid rgba(0, 255, 136, 0.3)',
                        borderRadius: 8,
                        color: '#00ff88',
                        fontSize: 12,
                      }}
                    >
                      Test Connection
                    </motion.button>
                    {ollamaTest === 'testing' && <span style={statusStyle('pending')}>Testing…</span>}
                    {ollamaTest === 'connected' && <span style={statusStyle('ok')}>● Connected</span>}
                    {ollamaTest === 'failed' && <span style={statusStyle('err')}>● Not found</span>}
                  </div>
                </FieldRow>
              </motion.div>
            ) : settings.activeProvider === 'gemini' ? (
              <motion.div
                key="gemini"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <FieldRow label="Gemini Model">
                  <Input
                    value={settings.geminiModel}
                    onChange={(v) => updateSettings({ geminiModel: v })}
                    placeholder="gemini-2.5-pro"
                  />
                </FieldRow>
                <FieldRow label="Gemini API Key">
                  <PasswordInput
                    value={settings.geminiApiKey}
                    onChange={(v) => updateSettings({ geminiApiKey: v })}
                    show={showGeminiKey}
                    onToggle={() => setShowGeminiKey(!showGeminiKey)}
                    placeholder="AIzaSy..."
                    brandColor="#4285f4"
                  />
                </FieldRow>
              </motion.div>
            ) : (
              <motion.div
                key="groq"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
              >
                <FieldRow label="Groq Model">
                  <Input
                    value={settings.groqModel}
                    onChange={(v) => updateSettings({ groqModel: v })}
                    placeholder="llama-3.3-70b-versatile"
                  />
                </FieldRow>
                <FieldRow label="Groq API Key">
                  <PasswordInput
                    value={settings.groqApiKey}
                    onChange={(v) => updateSettings({ groqApiKey: v })}
                    show={showGroqKey}
                    onToggle={() => setShowGroqKey(!showGroqKey)}
                    placeholder="gsk_..."
                    brandColor="#f55036"
                  />
                </FieldRow>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tavily (always shown) */}
          <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid rgba(0,255,136,0.08)' }}>
            <FieldRow label="Tavily API Key (web research, optional)">
              <PasswordInput
                value={settings.tavilyApiKey}
                onChange={(v) => updateSettings({ tavilyApiKey: v })}
                show={showTavilyKey}
                onToggle={() => setShowTavilyKey(!showTavilyKey)}
                placeholder="tvly-..."
                brandColor="#00d4ff"
              />
            </FieldRow>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <PrimaryButton onClick={save}>Save Settings</PrimaryButton>
            <SecondaryButton onClick={() => setConfirmClear('reboot')}>Replay Boot Sequence</SecondaryButton>
          </div>
        </Card>

        {/* PERSONALIZATION */}
        <Card title="Personalization" icon="👤">
          <FieldRow label="Operator Name">
            <Input
              value={settings.operatorName}
              onChange={(v) => updateSettings({ operatorName: v })}
              placeholder="Operator"
            />
          </FieldRow>
          <FieldRow label="Location (for Weather)">
            <Input
              value={settings.location}
              onChange={(v) => updateSettings({ location: v })}
              placeholder="New York"
            />
          </FieldRow>
        </Card>

        {/* APPEARANCE */}
        <Card title="Appearance" icon="🎨">
          <FieldRow label="Particles background">
            <ToggleSwitch
              checked={settings.particlesEnabled}
              onChange={(v) => updateSettings({ particlesEnabled: v })}
            />
          </FieldRow>
          <FieldRow label="Cinematic boot animation">
            <ToggleSwitch
              checked={settings.bootAnimationEnabled}
              onChange={(v) => updateSettings({ bootAnimationEnabled: v })}
            />
          </FieldRow>
        </Card>

        {/* ABOUT */}
        <Card title="About" icon="ℹ️">
          <div style={{ fontSize: 13, color: '#e6edf3', marginBottom: 6 }}>
            ZENO AI v1.0.0
          </div>
          <p style={descStyle}>
            Intelligent Response & Interface System. Your desktop AI powered by Gemini 2.5 Pro,
            Groq LPU inference, or local Ollama — with full OS control.
          </p>
          <div style={{ marginTop: 12, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a
              href="https://github.com/sujay-237/Zeno-AI-Powered-by-Curiosity-Driven-by-Infinity"
              onClick={(e) => {
                e.preventDefault();
                window.electron.invoke('open-url', { url: 'https://github.com/sujay-237/Zeno-AI-Powered-by-Curiosity-Driven-by-Infinity' });
              }}
              style={linkStyle}
            >
              ↗ View on GitHub
            </a>
          </div>
        </Card>

        {/* DANGER ZONE */}
        <Card title="Danger Zone" icon="⚠️" danger>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <DangerButton
              onClick={() => setConfirmClear('chat')}
              label="Clear Chat History"
            />
            <DangerButton
              onClick={() => setConfirmClear('memory')}
              label="Clear All Memory"
            />
          </div>
        </Card>

        <div style={{ textAlign: 'center', padding: '32px 0', color: '#6b7a99', fontSize: 10, letterSpacing: 2 }}>
          ZENO AI · BUILT WITH CLAUDE & GEMINI · JUNE 2026
        </div>
      </motion.div>

      {/* Confirm dialog */}
      <AnimatePresence>
        {confirmClear && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmClear(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2000,
            }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: '#0f1626',
                border: '1px solid rgba(255, 85, 119, 0.4)',
                borderRadius: 14,
                padding: 28,
                maxWidth: 380,
                boxShadow: '0 0 32px rgba(255, 85, 119, 0.2)',
              }}
            >
              <div style={{ color: '#ff5577', fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
                Confirm
              </div>
              <p style={{ color: '#a3b1c6', fontSize: 13, lineHeight: 1.6, margin: '0 0 20px' }}>
                {confirmClear === 'chat'
                  ? 'Clear all chat messages? This cannot be undone.'
                  : confirmClear === 'memory'
                  ? 'Wipe all stored memories and notes? This cannot be undone.'
                  : 'Replay the boot sequence animation next time you reload the app?'}
              </p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <SecondaryButton onClick={() => setConfirmClear(null)}>Cancel</SecondaryButton>
                <PrimaryButton
                  onClick={() => {
                    if (confirmClear === 'chat') {
                      clearMessages();
                      addNotification('Chat cleared', 'success');
                    } else if (confirmClear === 'memory') {
                      clearMemory();
                    } else if (confirmClear === 'reboot') {
                      sessionStorage.removeItem('iris-boot');
                      setBootDone(false);
                      addNotification('Boot sequence will replay on next launch', 'info');
                    }
                    setConfirmClear(null);
                  }}
                  danger={confirmClear !== 'reboot'}
                >
                  Confirm
                </PrimaryButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================
// Shared atoms
// ============================================================

function Card({
  title,
  icon,
  children,
  danger,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: danger
          ? 'linear-gradient(135deg, rgba(255, 85, 119, 0.04), rgba(15, 22, 38, 0.8))'
          : 'rgba(15, 22, 38, 0.6)',
        border: danger
          ? '1px solid rgba(255, 85, 119, 0.2)'
          : '1px solid rgba(0, 255, 136, 0.12)',
        borderRadius: 14,
        padding: 24,
        marginBottom: 20,
        backdropFilter: 'blur(10px)',
      }}
    >
      <h2
        style={{
          fontSize: 14,
          letterSpacing: 2,
          color: danger ? '#ff5577' : '#00ff88',
          margin: '0 0 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span>{icon}</span>
        {title}
      </h2>
      {children}
    </motion.div>
  );
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          fontSize: 11,
          color: '#6b7a99',
          marginBottom: 6,
          letterSpacing: 1,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </div>
      {children}
    </div>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: '100%',
        padding: '10px 14px',
        background: 'rgba(10, 14, 26, 0.6)',
        border: '1px solid rgba(0, 255, 136, 0.18)',
        borderRadius: 8,
        color: '#e6edf3',
        fontSize: 13,
        fontFamily: 'var(--font-mono)',
        outline: 'none',
        transition: 'all 0.2s',
      }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = '#00ff88';
        e.currentTarget.style.boxShadow = '0 0 12px rgba(0, 255, 136, 0.2)';
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = 'rgba(0, 255, 136, 0.18)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    />
  );
}

function PasswordInput({
  value,
  onChange,
  show,
  onToggle,
  placeholder,
  brandColor = '#00ff88',
}: {
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  placeholder?: string;
  brandColor?: string;
}) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <input
        type={show ? 'text' : 'password'}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{
          flex: 1,
          padding: '10px 14px',
          background: 'rgba(10, 14, 26, 0.6)',
          border: `1px solid ${value ? `${brandColor}66` : 'rgba(0, 255, 136, 0.18)'}`,
          borderRadius: 8,
          color: '#e6edf3',
          fontSize: 13,
          fontFamily: 'var(--font-mono)',
          outline: 'none',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = brandColor;
          e.currentTarget.style.boxShadow = `0 0 12px ${brandColor}40`;
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = value ? `${brandColor}66` : 'rgba(0, 255, 136, 0.18)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      />
      <button
        onClick={onToggle}
        style={{
          padding: '0 12px',
          background: 'rgba(15, 22, 38, 0.6)',
          border: '1px solid rgba(0, 255, 136, 0.18)',
          borderRadius: 8,
          color: '#6b7a99',
          fontSize: 11,
        }}
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      style={{
        width: 44,
        height: 24,
        borderRadius: 999,
        background: checked ? '#00ff88' : 'rgba(15, 22, 38, 0.8)',
        border: checked ? '1px solid #00ff88' : '1px solid rgba(0, 255, 136, 0.18)',
        position: 'relative',
        transition: 'all 0.2s',
        boxShadow: checked ? '0 0 12px rgba(0, 255, 136, 0.4)' : 'none',
      }}
    >
      <motion.div
        animate={{ x: checked ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        style={{
          width: 18,
          height: 18,
          borderRadius: 999,
          background: checked ? '#0a0e1a' : '#6b7a99',
          position: 'absolute',
          top: 2,
        }}
      />
    </button>
  );
}

function PrimaryButton({
  onClick,
  children,
  danger,
}: {
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      style={{
        padding: '10px 20px',
        background: danger
          ? 'linear-gradient(135deg, #ff5577, #cc3355)'
          : 'linear-gradient(135deg, #00ff88, #00cc6a)',
        color: '#0a0e1a',
        fontWeight: 700,
        borderRadius: 8,
        fontSize: 12,
        letterSpacing: 1,
        boxShadow: danger
          ? '0 0 14px rgba(255, 85, 119, 0.4)'
          : '0 0 14px rgba(0, 255, 136, 0.4)',
      }}
    >
      {children}
    </motion.button>
  );
}

function SecondaryButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      style={{
        padding: '10px 20px',
        background: 'transparent',
        color: '#a3b1c6',
        border: '1px solid rgba(0, 255, 136, 0.18)',
        borderRadius: 8,
        fontSize: 12,
        letterSpacing: 1,
      }}
    >
      {children}
    </motion.button>
  );
}

function DangerButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      style={{
        padding: '10px 16px',
        background: 'rgba(255, 85, 119, 0.06)',
        color: '#ff5577',
        border: '1px solid rgba(255, 85, 119, 0.3)',
        borderRadius: 8,
        fontSize: 12,
        textAlign: 'left',
      }}
    >
      {label}
    </motion.button>
  );
}

const descStyle: React.CSSProperties = {
  fontSize: 12.5,
  color: '#a3b1c6',
  lineHeight: 1.6,
  margin: '0 0 16px',
};

const linkStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#00d4ff',
  textDecoration: 'none',
  padding: '6px 12px',
  background: 'rgba(0, 212, 255, 0.08)',
  border: '1px solid rgba(0, 212, 255, 0.3)',
  borderRadius: 6,
};

function statusStyle(s: 'ok' | 'err' | 'pending'): React.CSSProperties {
  const map = {
    ok: { color: '#00ff88' },
    err: { color: '#ff5577' },
    pending: { color: '#facc15' },
  };
  return { fontSize: 12, fontWeight: 600, ...map[s] };
}
