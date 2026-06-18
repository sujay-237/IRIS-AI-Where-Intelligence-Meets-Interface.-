import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useIrisStore } from '../stores/iris.store';
import type { WeatherInfo } from '../../../shared/ipc-types';

export function ShieldDesktop() {
  const [time, setTime] = useState(new Date());
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [stats, setStats] = useState<{ disks: {label:string, value:number}[], cpuUsage: number, ramUsage: number, swapUsage: number } | null>(null);
  const location = useIrisStore((s) => s.settings.location);
  const operatorName = useIrisStore((s) => s.settings.operatorName);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await window.electron.invoke('get-weather', { city: location || 'New York' });
        if (res?.weather) setWeather(res.weather);
      } catch (err) {
        console.error('Failed to fetch weather', err);
      }
    };
    fetchWeather();
    const weatherTimer = setInterval(fetchWeather, 15 * 60 * 1000); // 15 mins
    return () => clearInterval(weatherTimer);
  }, [location]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await window.electron.invoke('get-system-stats');
        if (res) setStats(res);
      } catch (err) {}
    };
    fetchStats();
    const statsTimer = setInterval(fetchStats, 5000);
    return () => clearInterval(statsTimer);
  }, []);

  const hours = time.getHours().toString().padStart(2, '0');
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const monthNames = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const month = monthNames[time.getMonth()];
  const day = time.getDate().toString().padStart(2, '0');

  const launchApp = (name: string) => {
    window.electron.invoke('open-app', { name });
  };
  const openUrl = (url: string) => {
    window.electron.invoke('open-url', { url });
  };

  const cBrand = '#00e5ff';
  const cDark = 'rgba(0, 229, 255, 0.2)';

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } }
      }}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 10,
        fontFamily: 'var(--font-mono)',
      }}
    >
      {/* Top Bar Numbers */}
      <motion.div 
        variants={{ hidden: { y: -20, opacity: 0 }, visible: { y: 0, opacity: 1 } }}
        style={{
          position: 'absolute', top: 5, left: 20, right: 20,
          display: 'flex', justifyContent: 'space-between',
          borderBottom: `1px solid ${cDark}`, paddingBottom: 2,
        }}
      >
        {Array.from({ length: 30 }).map((_, i) => (
          <div key={i} style={{ fontSize: 10, color: cBrand, opacity: Math.random() * 0.5 + 0.3 }}>
            {(i + 1).toString().padStart(2, '0')}
          </div>
        ))}
      </motion.div>

      {/* Top Center: Operator Name */}
      <motion.div 
        variants={{ hidden: { y: -50, opacity: 0 }, visible: { y: 0, opacity: 1 } }}
        style={{
          position: 'absolute', top: 50, left: '50%', transform: 'translateX(-50%)',
          fontSize: 48, fontWeight: 900, color: cBrand, letterSpacing: 8,
          textShadow: `0 0 20px ${cBrand}, 0 0 40px ${cBrand}`,
          WebkitTextStroke: `1px ${cBrand}`,
          WebkitTextFillColor: 'transparent',
          opacity: 0.8,
          textTransform: 'uppercase',
        }}
      >
        {operatorName || 'OPERATOR'}
      </motion.div>

      {/* Top Right: Sujay Builds */}
      <motion.div 
        variants={{ hidden: { x: 50, opacity: 0 }, visible: { x: 0, opacity: 1 } }}
        style={{
          position: 'absolute', top: 50, right: 60,
          fontSize: 24, fontWeight: 900, color: cBrand, letterSpacing: 4,
          fontStyle: 'italic', textShadow: `0 0 10px ${cBrand}`,
        }}
      >
        Sujay Builds
      </motion.div>

      {/* Top Left: Massive Circular Date */}
      <motion.div 
        variants={{ hidden: { x: -50, scale: 0.8, opacity: 0 }, visible: { x: 0, scale: 1, opacity: 1 } }}
        style={{ position: 'absolute', top: 40, left: 40 }}
      >
        <div style={{ position: 'absolute', top: -15, right: -40, fontSize: 14, color: cBrand, textAlign: 'right' }}>
          <div>{month}</div>
          <div style={{ fontSize: 16 }}>{hours}:{minutes}</div>
        </div>
        <div style={{ position: 'relative', width: 140, height: 140 }}>
          <motion.svg width="140" height="140" animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}>
            <circle cx="70" cy="70" r="64" fill="none" stroke={cDark} strokeWidth="4" />
            <circle cx="70" cy="70" r="64" fill="none" stroke={cBrand} strokeWidth="4" strokeDasharray="40 160" />
            <circle cx="70" cy="70" r="54" fill="none" stroke={cBrand} strokeWidth="2" strokeDasharray="10 10" />
          </motion.svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 64, fontWeight: 900, color: '#fff', textShadow: `0 0 15px ${cBrand}`
          }}>
            {day}
          </div>
        </div>
      </motion.div>

      {/* Top Right: Circular Weather */}
      <motion.div 
        variants={{ hidden: { x: 50, scale: 0.8, opacity: 0 }, visible: { x: 0, scale: 1, opacity: 1 } }}
        style={{ position: 'absolute', top: 90, right: 80 }}
      >
        <div style={{ position: 'relative', width: 100, height: 100 }}>
          <motion.svg width="100" height="100" animate={{ rotate: -360 }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}>
            <circle cx="50" cy="50" r="46" fill="none" stroke={cDark} strokeWidth="4" />
            <circle cx="50" cy="50" r="46" fill="none" stroke={cBrand} strokeWidth="4" strokeDasharray="80 120" />
            <circle cx="50" cy="50" r="38" fill="none" stroke={cBrand} strokeWidth="1" strokeDasharray="5 5" />
          </motion.svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            color: '#fff', textShadow: `0 0 10px ${cBrand}`
          }}>
            <div style={{ fontSize: 32, fontWeight: 900 }}>{weather ? Math.round(weather.temp) : '--'}°</div>
          </div>
        </div>
      </motion.div>

      {/* Left Panel: Storage, Energy, Apps */}
      <motion.div 
        variants={{ hidden: { x: -50, opacity: 0 }, visible: { x: 0, opacity: 1 } }}
        style={{ position: 'absolute', top: 200, left: 40, width: 200, display: 'flex', flexDirection: 'column', gap: 30, pointerEvents: 'auto' }}
      >
        {/* Storage Drives */}
        <div>
          {stats?.disks ? stats.disks.map((d, i) => (
            <StorageDrive key={i} label={d.label} value={d.value} />
          )) : (
            <StorageDrive label="C:" value={0} />
          )}
        </div>

        {/* Energy Circle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
          <div style={{ position: 'relative', width: 70, height: 70 }}>
            <svg width="70" height="70" viewBox="0 0 70 70">
              <circle cx="35" cy="35" r="30" fill="none" stroke={cDark} strokeWidth="4" />
              <circle cx="35" cy="35" r="30" fill="none" stroke={cBrand} strokeWidth="4" strokeDasharray="188" strokeDashoffset="0" />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800, color: cBrand }}>
              100%
            </div>
          </div>
          <div style={{ fontSize: 10, color: cBrand, letterSpacing: 1 }}>ENERGY<br/>MAXIMUM</div>
        </div>

        {/* Apps List */}
        <div>
          <div style={{ fontSize: 12, color: cBrand, borderBottom: `1px solid ${cDark}`, paddingBottom: 4, marginBottom: 10 }}>SYSTEM APPS</div>
          {['Chrome', 'VS Code', 'Explorer', 'Terminal', 'Settings'].map((app, i) => (
            <motion.div
              key={i}
              whileHover={{ x: 5, color: '#fff', background: cDark }}
              onClick={() => launchApp(app)}
              style={{
                fontSize: 12, color: '#7dd3fc', padding: '6px 10px',
                cursor: 'pointer', borderLeft: `2px solid ${cBrand}`, marginBottom: 4,
                transition: 'all 0.2s', display: 'flex', alignItems: 'center'
              }}
            >
              <span style={{ fontSize: 8, marginRight: 8 }}>▶</span> {app}
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Right Panel: CPU, Web Links, News */}
      <motion.div 
        variants={{ hidden: { x: 50, opacity: 0 }, visible: { x: 0, opacity: 1 } }}
        style={{ position: 'absolute', top: 220, right: 40, width: 220, display: 'flex', flexDirection: 'column', gap: 30, pointerEvents: 'auto' }}
      >
        {/* System Diagnostics */}
        <div style={{ border: `1px solid ${cDark}`, padding: 15, background: 'rgba(0,229,255,0.05)' }}>
          <div style={{ fontSize: 14, color: cBrand, marginBottom: 10, textAlign: 'center', letterSpacing: 2 }}>SYSTEMA</div>
          <SysBar label="CPU Usage" val={stats?.cpuUsage || 0} />
          <SysBar label="RAM Usage" val={stats?.ramUsage || 0} />
          <SysBar label="SWAP Usage" val={stats?.swapUsage || 0} />
        </div>

        {/* Quick Links */}
        <div>
          {['YouTube', 'GitHub', 'X / Twitter', 'Wikipedia', 'Reddit'].map((link, i) => (
            <motion.div
              key={i}
              whileHover={{ x: -5, color: '#fff', background: cDark }}
              onClick={() => {
                 const urls = {
                   'YouTube': 'https://youtube.com',
                   'GitHub': 'https://github.com',
                   'X / Twitter': 'https://twitter.com',
                   'Wikipedia': 'https://wikipedia.org',
                   'Reddit': 'https://reddit.com'
                 };
                 openUrl(urls[link]);
              }}
              style={{
                fontSize: 12, color: '#7dd3fc', padding: '6px 10px',
                cursor: 'pointer', borderRight: `2px solid ${cBrand}`, marginBottom: 4,
                transition: 'all 0.2s', textAlign: 'right'
              }}
            >
              {link} <span style={{ fontSize: 8, marginLeft: 8 }}>◀</span>
            </motion.div>
          ))}
        </div>

        {/* Diagnostic Text Feed */}
        <div style={{ border: `1px solid ${cDark}`, padding: 15, fontSize: 10, color: '#7dd3fc', lineHeight: 1.6, background: 'rgba(0,229,255,0.02)' }}>
          <div style={{ color: cBrand, borderBottom: `1px solid ${cDark}`, paddingBottom: 4, marginBottom: 8, textAlign: 'center' }}>DIAGNOSTICS</div>
          &gt; Scanning perimeter networks...<br/>
          &gt; External connections: SECURE<br/>
          &gt; Repulsor systems: OFFLINE<br/>
          &gt; Jarvis protocol: INACTIVE<br/>
          &gt; IRIS AI Neural Net: ONLINE<br/>
          &gt; Warning: Unknown signature detected.<br/>
          &gt; Adjusting orbital satellites...
        </div>
      </motion.div>

      {/* Bottom Dock */}
      <motion.div 
        variants={{ hidden: { y: 50, opacity: 0 }, visible: { y: 0, opacity: 1 } }}
        style={{ position: 'absolute', bottom: 20, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 20, pointerEvents: 'auto' }}
      >
        {Array.from({ length: 9 }).map((_, i) => (
          <DockIcon key={i} delay={i * 0.1} />
        ))}
      </motion.div>
    </motion.div>
  );
}

function StorageDrive({ label, value }: { label: string; value: number }) {
  const cBrand = '#00e5ff';
  const cDark = 'rgba(0, 229, 255, 0.2)';
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: cBrand, marginBottom: 4 }}>
        <span>{label} VOLUME</span>
        <span>{value}%</span>
      </div>
      <div style={{ height: 8, background: cDark, position: 'relative', overflow: 'hidden' }}>
        <motion.div 
          className="ambient-drift"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          style={{
            position: 'absolute', top: 0, left: 0, bottom: 0, width: `${value}%`, background: cBrand }}
        />
      </div>
    </div>
  );
}

function SysBar({ label, val }: { label: string; val: number }) {
  const cBrand = '#00e5ff';
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#7dd3fc', marginBottom: 2 }}>
        <span>{label}</span>
        <span>{val}%</span>
      </div>
      <div style={{ height: 4, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${val}%` }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.5 }}
          style={{ height: '100%', background: cBrand }}
        />
      </div>
    </div>
  );
}

function DockIcon({ delay }: { delay: number }) {
  const cBrand = '#00e5ff';
  return (
    <motion.div
      whileHover={{ scale: 1.2, filter: 'brightness(1.5)' }}
      style={{
        width: 50, height: 50, borderRadius: '50%',
        border: `2px solid ${cBrand}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0, 229, 255, 0.1)',
        cursor: 'pointer',
        boxShadow: `0 0 10px rgba(0, 229, 255, 0.3)`
      }}
    >
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ duration: 10 + Math.random() * 5, repeat: Infinity, ease: 'linear' }}
        style={{ width: 30, height: 30, border: `2px dashed ${cBrand}`, borderRadius: '50%' }}
      />
      <motion.div 
        animate={{ scale: [0.5, 0.8, 0.5] }}
        transition={{ duration: 2, repeat: Infinity, delay }}
        style={{ position: 'absolute', width: 10, height: 10, background: cBrand, borderRadius: '50%' }}
      />
    </motion.div>
  );
}
