import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useIrisStore } from './stores/iris.store';
import { Sidebar } from './components/Sidebar';
import { CommandBar } from './components/CommandBar';
import { NotificationStack } from './components/NotificationStack';
import { BootSequence } from './components/BootSequence';
import { BackgroundFX } from './components/ParticleField';
import { ArcReactorHUD } from './components/ArcReactorHUD';
import { ShieldDesktop } from './components/ShieldDesktop';
import { WakeWordListener } from './components/WakeWordListener';
import { VoiceHUD } from './components/VoiceHUD';
import { HomePage } from './pages/Home';
import { SettingsPage } from './pages/Settings';
import { MemoryPage } from './pages/Memory';

export default function App() {
  const currentPage = useIrisStore((s) => s.currentPage);
  const settings = useIrisStore((s) => s.settings);
  const appendStream = useIrisStore((s) => s.appendStream);
  const finalizeStream = useIrisStore((s) => s.finalizeStream);
  const setProcessing = useIrisStore((s) => s.setProcessing);
  const addNotification = useIrisStore((s) => s.addNotification);
  const bootDone = useIrisStore((s) => s.bootDone);
  const setBootDone = useIrisStore((s) => s.setBootDone);
  const hydrateSettings = useIrisStore((s) => s.hydrateSettings);

  const [aiMode, setAiMode] = useState(false);
  const [aiFullscreen, setAiFullscreen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s: any = await window.electron.invoke('get-settings');
        if (s) hydrateSettings(s);
      } catch {}
    })();
  }, [hydrateSettings]);

  useEffect(() => {
    const offChunk = window.electron.on('ai-stream-chunk', (data: { chunk: string; done: boolean; streamId: string }) => {
      if (data.done) finalizeStream(data.streamId);
      else appendStream(data.chunk, data.streamId);
      setAiMode(true); // Open AI panel if not open
    });
    const offProcessing = window.electron.on('processing', () => setProcessing(true));
    const offDone = window.electron.on('processing-done', () => setProcessing(false));
    const offError = window.electron.on('ai-error', (data: { message: string; streamId: string }) => {
      addNotification(data.message || 'AI error', 'error');
      setProcessing(false);
    });
    const offToolStart = window.electron.on('tool-start', (data: { name: string; streamId: string }) => {
      addNotification(`Running: ${data.name}`, 'info');
    });
    const offToolDone = window.electron.on('tool-done', (data: { name: string; result: string; streamId: string }) => {
      addNotification(`✓ ${data.name}: ${(data.result || '').slice(0, 60)}`, 'success');
      const storeState = useIrisStore.getState();
      if (storeState.settings.voiceEnabled && window.speechSynthesis && data.result) {
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.result));
      }
    });

    const handleGlobalVoiceCommand = (e: any) => {
      const command = e.detail;
      if (command) {
        setAiMode(true); // Open panel
        useIrisStore.getState().setPage('home'); // Go to home
        setTimeout(() => {
          if (!useIrisStore.getState().isProcessing) {
            const streamId = `s_${Date.now()}`;
            useIrisStore.getState().addMessage({ id: streamId + '_user', role: 'user', content: command, timestamp: Date.now() });
            useIrisStore.getState().pushCommand(command);
            useIrisStore.getState().setProcessing(true);
            const messages = useIrisStore.getState().messages.slice(0, -1);
            window.electron.invoke('ai-chat', { message: command, history: messages, streamId }).catch(err => {
              addNotification(err.message || 'AI request failed', 'error');
              useIrisStore.getState().setProcessing(false);
            });
          }
        }, 100);
      }
    };
    window.addEventListener('execute-voice-command', handleGlobalVoiceCommand);

    return () => {
      window.removeEventListener('execute-voice-command', handleGlobalVoiceCommand);
      offChunk(); offProcessing(); offDone(); offError(); offToolStart(); offToolDone();
    };
  }, [appendStream, finalizeStream, setProcessing, addNotification]);

  useEffect(() => {
    if (settings.bootAnimationEnabled === false) {
      sessionStorage.setItem('iris-boot', 'done');
      setBootDone(true);
    } else if (sessionStorage.getItem('iris-boot') === 'done') {
      setBootDone(true);
    }
  }, [settings.bootAnimationEnabled, setBootDone]);

  useEffect(() => {
    if (bootDone && !sessionStorage.getItem('iris-greeted')) {
      sessionStorage.setItem('iris-greeted', 'true');
      const op = useIrisStore.getState().settings.operatorName || 'Operator';
      const greeting = `Hello ${op}, Welcome to Iris AI. What's onboard today?`;
      
      useIrisStore.getState().addMessage({
        id: `msg_greet_${Date.now()}`,
        role: 'assistant',
        content: greeting,
        timestamp: Date.now()
      });

      if (useIrisStore.getState().settings.voiceEnabled && window.speechSynthesis) {
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(greeting));
      }
    }
  }, [bootDone]);

  return (
    <BackgroundFX>
      <div
        style={{
          width: '100vw',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'transparent',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <WakeWordListener />
        <VoiceHUD />
        <div className="drag-region" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 30, zIndex: 9999 }} />
        
        {/* The Desktop */}
        <ArcReactorHUD />
        <ShieldDesktop />

        {/* AI Mode Toggle Button */}
        <div style={{ position: 'absolute', bottom: 30, right: 40, zIndex: 50, pointerEvents: 'auto' }}>
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: '0 0 15px rgba(0,229,255,0.6)' }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setAiMode(!aiMode)}
            style={{
              width: 80, height: 80, borderRadius: '50%',
              background: aiMode ? 'rgba(0, 229, 255, 0.2)' : 'rgba(0, 0, 0, 0.5)',
              border: '2px solid #00e5ff',
              color: '#fff', fontSize: 14, fontWeight: 'bold',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 10px rgba(0,229,255,0.3)',
            }}
          >
            <span style={{ fontSize: 24 }}>🧠</span>
            <span style={{ fontSize: 10, marginTop: 4 }}>IRIS AI</span>
          </motion.button>
        </div>

        {/* AI Overlay Panel */}
        <AnimatePresence>
          {aiMode && (
            <motion.div
              drag={!aiFullscreen}
              dragMomentum={false}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ 
                opacity: 1, 
                scale: 1,
                top: aiFullscreen ? 0 : 20,
                right: aiFullscreen ? 0 : 20,
                width: aiFullscreen ? '100vw' : 750,
                height: aiFullscreen ? '100vh' : 'calc(100vh - 150px)',
                borderRadius: aiFullscreen ? 0 : 12
              }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3, type: 'spring', damping: 25, stiffness: 200 }}
              className="hud-panel"
              style={{
                position: 'absolute',
                display: 'flex',
                overflow: 'hidden',
                zIndex: 9000,
                pointerEvents: 'auto',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5), 0 0 20px rgba(0,229,255,0.2)'
              }}
            >
              {/* Internal Window Controls Header */}
              <div 
                className="drag-region"
                style={{ 
                  position: 'absolute', top: 0, left: 0, right: 0, height: 30, 
                  display: 'flex', justifyContent: 'flex-end', alignItems: 'center', 
                  paddingRight: aiFullscreen ? 120 : 10, gap: 5, zIndex: 50,
                  background: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)'
                }}
              >
                <button 
                  className="no-drag"
                  onClick={() => setAiMode(false)}
                  style={{ width: 24, height: 24, color: '#7dd3fc', background: 'transparent', cursor: 'pointer', border: 'none' }}
                >
                  —
                </button>
                <button 
                  className="no-drag"
                  onClick={() => setAiFullscreen(!aiFullscreen)}
                  style={{ width: 24, height: 24, color: '#7dd3fc', background: 'transparent', cursor: 'pointer', border: 'none' }}
                >
                  {aiFullscreen ? '❐' : '▢'}
                </button>
                <button 
                  className="no-drag"
                  onClick={() => setAiMode(false)}
                  style={{ width: 24, height: 24, color: '#ff5577', background: 'transparent', cursor: 'pointer', border: 'none' }}
                >
                  ✕
                </button>
              </div>

              <Sidebar collapsed={false} onToggle={() => {}} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 15, paddingTop: 35, position: 'relative' }}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentPage}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                  >
                    {currentPage === 'home' && <HomePage />}
                    {currentPage === 'settings' && <SettingsPage />}
                    {currentPage === 'memory' && <MemoryPage />}
                  </motion.div>
                </AnimatePresence>
                {currentPage === 'home' && <div style={{ marginTop: 10 }}><CommandBar /></div>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <NotificationStack />

        <AnimatePresence>
          {!bootDone && <BootSequence onDone={() => setBootDone(true)} />}
        </AnimatePresence>

        {/* Close/Min Window Controls inside desktop top right */}
        <div className="no-drag" style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 4, zIndex: 10000, pointerEvents: 'auto' }}>
          <TitleButton onClick={() => window.electron.invoke('window-minimize')} symbol="—" />
          <TitleButton onClick={() => window.electron.invoke('window-maximize')} symbol="▢" />
          <TitleButton onClick={() => window.electron.invoke('window-hide')} symbol="✕" danger />
        </div>
      </div>
    </BackgroundFX>
  );
}

function TitleButton({ onClick, symbol, danger }: { onClick: () => void; symbol: string; danger?: boolean }) {
  return (
    <motion.button
      whileHover={{ background: danger ? 'rgba(255, 85, 119, 0.3)' : 'rgba(0, 229, 255, 0.2)' }}
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      style={{
        width: 32, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: danger ? '#ff5577' : '#7dd3fc', fontSize: 12, borderRadius: 2, transition: 'background 0.15s',
        clipPath: 'polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px)',
      }}
    >
      {symbol}
    </motion.button>
  );
}
