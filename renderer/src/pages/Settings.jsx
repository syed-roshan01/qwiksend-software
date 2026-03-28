import { useState, useEffect, useRef } from 'react';
import { useApp } from '../contexts/AppContext.jsx';
import { api } from '../api.js';
import { useNavigate } from 'react-router-dom';
import { Skeleton, SkeletonText, SkeletonCard } from '../components/Skeleton.jsx';

// ═══════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════

const UI_TEXT = {
  PAGE: {
    TITLE: 'Safety Settings',
    SUBTITLE: 'Configure anti-ban protection and message limits',
  },
  TABS: {
    GENERAL: 'General',
    PROTECTION: 'Protection',
    BACKUP: 'Backup',
  },
  SECTIONS: {
    SCORE: 'Protection Score',
    DELAYS: 'Message Delays',
    BATCHING: 'Batch Settings',
    LIMITS: 'Daily Limits',
    TYPING: 'Typing Simulation',
    TIME_WINDOW: 'Time Window',
    PRESETS: 'Presets',
    HOOKS: 'Hook Numbers',
    THEME: 'Appearance',
    BACKUP_RESTORE: 'Backup & Restore',
  },
  LABELS: {
    MIN_DELAY: 'Minimum Delay',
    MAX_DELAY: 'Maximum Delay',
    DELAY_ENABLED: 'Enable delays between messages',
    BATCH_ENABLED: 'Enable batch sending',
    BATCH_SIZE: 'Messages per batch',
    BATCH_PAUSE: 'Pause between batches',
    DAILY_LIMIT: 'Daily message limit',
    LIMIT_ENABLED: 'Enable daily limit',
    TYPING_ENABLED: 'Simulate human typing',
    TYPING_DURATION: 'Typing duration',
    TIME_WINDOW_ENABLED: 'Restrict sending hours',
    TIME_WINDOW_START: 'Start time',
    TIME_WINDOW_END: 'End time',
    SMART_PROTECTION: 'Smart Protection',
    KEEP_AWAKE: 'Keep screen awake',
  },
  BUTTONS: {
    SAVE: 'Save Settings',
    SAVED: 'Saved!',
    RESET: 'Reset to Defaults',
    APPLY: 'Apply Preset',
    ADD_HOOK: 'Add Number',
    BACKUP: 'Download Backup',
    RESTORE: 'Restore Backup',
    EXPORT: 'Export',
    IMPORT: 'Import',
  },
  PRESETS: {
    NEW: { label: 'New Account', desc: 'Conservative limits for new numbers' },
    WARM: { label: 'Warmed Up', desc: 'Moderate limits for established numbers' },
    MAX: { label: 'Maximum', desc: 'Higher limits for trusted numbers' },
  },
  SCORE: {
    EXCELLENT: 'Excellent',
    GOOD: 'Good',
    MODERATE: 'Moderate',
    POOR: 'Poor',
  },
};

const DEFAULTS = {
  minDelay: 25,
  maxDelay: 40,
  delayEnabled: true,
  batchEnabled: true,
  batchSize: 20,
  batchPauseMin: 60,
  batchPauseMax: 120,
  dailyLimitEnabled: true,
  dailyLimit: 50,
  typingEnabled: true,
  typingMin: 2,
  typingMax: 5,
  companyName: 'QwikSend',
  companyPhone: '9972200910',
  companyEmail: 'support@qwiksend.com',
  companyWebsite: 'qwiksend.com',
  smartProtection: false,
  timeWindowEnabled: false,
  timeWindowStart: '09:00',
  timeWindowEnd: '19:00',
  startDelayEnabled: false,
  startDelayMin: 2,
  startDelayMax: 15,
  autoWarmupEnabled: false,
  warmupStartedAt: null,
  keepAwakeEnabled: false,
};

const PRESETS = {
  new: { ...DEFAULTS, dailyLimit: 50, minDelay: 25, maxDelay: 45 },
  warm: { ...DEFAULTS, dailyLimit: 150, minDelay: 20, maxDelay: 35 },
  max: { ...DEFAULTS, dailyLimit: 300, minDelay: 20, maxDelay: 25, batchPauseMin: 30, batchPauseMax: 60 },
};

// ═══════════════════════════════════════════════════════════
// Skeleton Component
// ═══════════════════════════════════════════════════════════

function SettingsSkeleton() {
  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <Skeleton width={140} height={24} style={{ marginBottom: 8 }} />
          <Skeleton width={280} height={14} />
        </div>
      </div>

      <Skeleton width={300} height={36} style={{ marginBottom: 20 }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Score Card */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            <Skeleton width={80} height={80} circle />
            <div style={{ flex: 1 }}>
              <Skeleton width={120} height={18} style={{ marginBottom: 12 }} />
              <SkeletonText lines={2} width={['60%', '40%']} />
            </div>
          </div>
        </div>

        {/* Settings Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          <SkeletonCard header rows={4} />
          <SkeletonCard header rows={4} />
          <SkeletonCard header rows={3} />
          <SkeletonCard header rows={3} />
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Helper Functions
// ═══════════════════════════════════════════════════════════

function calcScore(s) {
  let score = 100;
  if (!s.delayEnabled) score -= 30;
  if (s.minDelay < 20) score -= 15;
  else if (s.minDelay < 30) score -= 10;
  if (!s.batchEnabled) score -= 20;
  if (s.batchSize > 15) score -= 7;
  if (s.dailyLimit > 200) score -= 15;
  if (!s.typingEnabled) score -= 10;
  if (!s.dailyLimitEnabled) score -= 10;
  return Math.max(0, score);
}

function getScoreLabel(score) {
  if (score >= 90) return UI_TEXT.SCORE.EXCELLENT;
  if (score >= 75) return UI_TEXT.SCORE.GOOD;
  if (score >= 50) return UI_TEXT.SCORE.MODERATE;
  return UI_TEXT.SCORE.POOR;
}

function getScoreColor(score) {
  if (score >= 90) return 'var(--green)';
  if (score >= 75) return 'var(--blue)';
  if (score >= 50) return 'var(--orange)';
  return 'var(--red)';
}

// ═══════════════════════════════════════════════════════════
// Components
// ═══════════════════════════════════════════════════════════

function Toggle({ checked, onChange, warnOff, label }) {
  const { showConfirm } = useApp();
  
  function handleChange(e) {
    const newChecked = e.target.checked;
    if (warnOff && !newChecked) {
      showConfirm(
        'Disable Protection',
        `Disabling "${label}" will reduce your protection score. Are you sure?`,
        { danger: true, confirmLabel: 'Disable' }
      ).then(ok => {
        if (ok) onChange({ target: { checked: newChecked } });
      });
      return;
    }
    onChange({ target: { checked: newChecked } });
  }

  return (
    <label className="toggle-switch">
      <input type="checkbox" checked={checked} onChange={handleChange} />
      <span className="toggle-slider" />
    </label>
  );
}

function RiskChip({ value, low, high }) {
  const color = value <= low ? 'var(--green)' : value <= high ? 'var(--orange)' : 'var(--red)';
  const label = value <= low ? 'Safe' : value <= high ? 'Moderate' : 'Risky';
  return (
    <span className="risk-chip" style={{ background: `${color}22`, color }}>
      {label}
    </span>
  );
}

function ScoreRing({ score }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - score / 100);
  const color = getScoreColor(score);

  return (
    <div style={{ position: 'relative', width: 80, height: 80 }}>
      <svg width="80" height="80" viewBox="0 0 80 80">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="var(--bg4)"
          strokeWidth="8"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease' }}
          transform="rotate(-90 40 40)"
        />
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{ fontSize: 20, fontWeight: 800, color }}>{score}</div>
        <div style={{ fontSize: 10, color: 'var(--txt3)' }}>score</div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════════════════════

export default function Settings() {
  const { showToast, showConfirm } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState('general');
  
  // Secret license portal trigger
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef(null);
  function handleVersionClick() {
    clickCountRef.current += 1;
    clearTimeout(clickTimerRef.current);
    if (clickCountRef.current >= 3) {
      clickCountRef.current = 0;
      navigate('/zyq');
      return;
    }
    clickTimerRef.current = setTimeout(() => { clickCountRef.current = 0; }, 1500);
  }

  // State
  const [s, setS] = useState(DEFAULTS);
  const [daily, setDaily] = useState({ count: 0 });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hooks, setHooks] = useState([]);
  const [theme, setTheme] = useState(() => localStorage.getItem('wa-theme') || 'dark');

  // Load data
  useEffect(() => {
    Promise.all([api.getSettings(), api.getDailyStats(), api.getHookNumbers()])
      .then(([sett, d, h]) => {
        setS({ ...DEFAULTS, ...sett });
        setDaily(d);
        setHooks(Array.isArray(h) ? h : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Theme effect
  useEffect(() => {
    const apply = (t) => {
      const resolved = t === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : t;
      document.documentElement.setAttribute('data-theme', resolved);
      localStorage.setItem('wa-theme', t);
    };
    apply(theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const h = () => apply('system');
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, [theme]);

  // Auto-refresh daily count
  useEffect(() => {
    if (tab !== 'general') return;
    const id = setInterval(() => {
      api.getDailyStats().then(d => setDaily(d)).catch(() => {});
    }, 8000);
    return () => clearInterval(id);
  }, [tab]);

  // Keep awake effect
  useEffect(() => {
    if (window.electronAPI?.setKeepAwake) {
      window.electronAPI.setKeepAwake(!!s.keepAwakeEnabled);
    }
  }, [s.keepAwakeEnabled]);

  const set = (key, val) => setS(p => ({ ...p, [key]: val }));

  async function saveSettings() {
    try {
      const res = await api.updateSettings(s);
      setS(res);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      showToast('Settings saved');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  function applyPreset(key) {
    setS(PRESETS[key]);
    showToast(`Preset "${UI_TEXT.PRESETS[key.toUpperCase()].label}" applied`);
  }

  function resetToSafeDefaults() {
    setS(DEFAULTS);
    showToast('Reset to safe defaults — click Save to apply');
  }

  const score = calcScore(s);
  const scoreLabel = getScoreLabel(score);
  const scoreColor = getScoreColor(score);

  if (loading) {
    return <SettingsSkeleton />;
  }

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>{UI_TEXT.PAGE.TITLE}</h1>
          <p className="page-sub">{UI_TEXT.PAGE.SUBTITLE}</p>
        </div>
        <div style={{ fontSize: 12, color: 'var(--txt3)', textAlign: 'right' }}>
          <div onClick={handleVersionClick} style={{ cursor: 'default' }}>
            v2.0.0
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {['general', 'protection', 'backup'].map(t => (
          <button
            key={t}
            className={`settings-tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {UI_TEXT.TABS[t.toUpperCase()]}
          </button>
        ))}
      </div>

      {/* General Tab */}
      {tab === 'general' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Protection Score */}
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
              <ScoreRing score={score} />
              <div style={{ flex: 1, minWidth: 200 }}>
                <h3 style={{ margin: '0 0 8px' }}>{UI_TEXT.SECTIONS.SCORE}</h3>
                <div style={{ 
                  fontSize: 24, 
                  fontWeight: 700, 
                  color: scoreColor,
                  marginBottom: 4,
                }}>
                  {scoreLabel}
                </div>
                <p style={{ fontSize: 13, color: 'var(--txt3)', margin: 0 }}>
                  Higher scores provide better protection against bans
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {Object.entries(UI_TEXT.PRESETS).map(([key, { label, desc }]) => (
                  <button
                    key={key}
                    className="btn btn-ghost btn-sm"
                    onClick={() => applyPreset(key)}
                    title={desc}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Settings Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            {/* Message Delays */}
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0 }}>{UI_TEXT.SECTIONS.DELAYS}</h3>
                <Toggle 
                  checked={s.delayEnabled} 
                  onChange={() => set('delayEnabled', !s.delayEnabled)}
                  warnOff
                  label="Message delays"
                />
              </div>
              
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="form-group" style={{ flex: 1, margin: 0 }}>
                  <label>{UI_TEXT.LABELS.MIN_DELAY}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      value={s.minDelay}
                      onChange={e => set('minDelay', parseInt(e.target.value) || 20)}
                      min={5}
                      max={120}
                      disabled={!s.delayEnabled}
                      style={{ width: 70 }}
                    />
                    <span style={{ color: 'var(--txt3)' }}>sec</span>
                  </div>
                </div>
                <div className="form-group" style={{ flex: 1, margin: 0 }}>
                  <label>{UI_TEXT.LABELS.MAX_DELAY}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      value={s.maxDelay}
                      onChange={e => set('maxDelay', parseInt(e.target.value) || 40)}
                      min={5}
                      max={300}
                      disabled={!s.delayEnabled}
                      style={{ width: 70 }}
                    />
                    <span style={{ color: 'var(--txt3)' }}>sec</span>
                  </div>
                </div>
              </div>
              
              <RiskChip value={s.minDelay} low={30} high={20} />
            </div>

            {/* Daily Limits */}
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0 }}>{UI_TEXT.SECTIONS.LIMITS}</h3>
                <Toggle 
                  checked={s.dailyLimitEnabled} 
                  onChange={() => set('dailyLimitEnabled', !s.dailyLimitEnabled)}
                />
              </div>
              
              <div className="form-group" style={{ margin: 0 }}>
                <label>{UI_TEXT.LABELS.DAILY_LIMIT}</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="number"
                    value={s.dailyLimit}
                    onChange={e => set('dailyLimit', parseInt(e.target.value) || 50)}
                    min={10}
                    max={1000}
                    disabled={!s.dailyLimitEnabled}
                    style={{ width: 100 }}
                  />
                  <span style={{ color: 'var(--txt3)' }}>messages/day</span>
                </div>
              </div>
              
              <div style={{ 
                marginTop: 12, 
                padding: 12, 
                background: 'var(--bg3)', 
                borderRadius: 8,
                fontSize: 13,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: 'var(--txt3)' }}>Used today:</span>
                  <span style={{ fontWeight: 600 }}>{daily.count || 0} / {s.dailyLimitEnabled ? s.dailyLimit : '∞'}</span>
                </div>
                <div style={{ 
                  height: 4, 
                  background: 'var(--bg4)', 
                  borderRadius: 2,
                  overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%',
                    width: `${Math.min(100, ((daily.count || 0) / (s.dailyLimitEnabled ? s.dailyLimit : 100)) * 100)}%`,
                    background: (daily.count || 0) > (s.dailyLimit * 0.9) ? 'var(--red)' : 'var(--green)',
                    borderRadius: 2,
                    transition: 'width 0.3s ease',
                  }} />
                </div>
              </div>
            </div>

            {/* Batch Settings */}
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0 }}>{UI_TEXT.SECTIONS.BATCHING}</h3>
                <Toggle 
                  checked={s.batchEnabled} 
                  onChange={() => set('batchEnabled', !s.batchEnabled)}
                />
              </div>
              
              <div className="form-group">
                <label>{UI_TEXT.LABELS.BATCH_SIZE}</label>
                <input
                  type="number"
                  value={s.batchSize}
                  onChange={e => set('batchSize', parseInt(e.target.value) || 20)}
                  min={5}
                  max={100}
                  disabled={!s.batchEnabled}
                  style={{ width: 80 }}
                />
              </div>
              
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="form-group" style={{ flex: 1, margin: 0 }}>
                  <label>{UI_TEXT.LABELS.BATCH_PAUSE} (min)</label>
                  <input
                    type="number"
                    value={s.batchPauseMin}
                    onChange={e => set('batchPauseMin', parseInt(e.target.value) || 60)}
                    min={10}
                    max={600}
                    disabled={!s.batchEnabled}
                    style={{ width: 70 }}
                  />
                </div>
                <div className="form-group" style={{ flex: 1, margin: 0 }}>
                  <label>Max (sec)</label>
                  <input
                    type="number"
                    value={s.batchPauseMax}
                    onChange={e => set('batchPauseMax', parseInt(e.target.value) || 120)}
                    min={10}
                    max={600}
                    disabled={!s.batchEnabled}
                    style={{ width: 70 }}
                  />
                </div>
              </div>
            </div>

            {/* Typing Simulation */}
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0 }}>{UI_TEXT.SECTIONS.TYPING}</h3>
                <Toggle 
                  checked={s.typingEnabled} 
                  onChange={() => set('typingEnabled', !s.typingEnabled)}
                />
              </div>
              
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="form-group" style={{ flex: 1, margin: 0 }}>
                  <label>Min</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      value={s.typingMin}
                      onChange={e => set('typingMin', parseInt(e.target.value) || 2)}
                      min={1}
                      max={10}
                      disabled={!s.typingEnabled}
                      style={{ width: 60 }}
                    />
                    <span style={{ color: 'var(--txt3)' }}>sec</span>
                  </div>
                </div>
                <div className="form-group" style={{ flex: 1, margin: 0 }}>
                  <label>Max</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      value={s.typingMax}
                      onChange={e => set('typingMax', parseInt(e.target.value) || 5)}
                      min={1}
                      max={10}
                      disabled={!s.typingEnabled}
                      style={{ width: 60 }}
                    />
                    <span style={{ color: 'var(--txt3)' }}>sec</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Theme */}
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 16px' }}>{UI_TEXT.SECTIONS.THEME}</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { key: 'light', label: 'Light' },
                { key: 'dark', label: 'Dark' },
                { key: 'system', label: 'System' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  className={`btn ${theme === key ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setTheme(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn btn-ghost" onClick={resetToSafeDefaults}>
              {UI_TEXT.BUTTONS.RESET}
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={{ 
                opacity: saved ? 1 : 0,
                color: 'var(--green)',
                fontSize: 13,
                transition: 'opacity 0.3s',
              }}>
                {UI_TEXT.BUTTONS.SAVED}
              </span>
              <button className="btn btn-primary" onClick={saveSettings}>
                {UI_TEXT.BUTTONS.SAVE}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Protection Tab */}
      {tab === 'protection' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: '0 0 4px' }}>{UI_TEXT.LABELS.SMART_PROTECTION}</h3>
                <p style={{ fontSize: 13, color: 'var(--txt3)', margin: 0 }}>
                  Automatically adjusts delays based on account age and activity
                </p>
              </div>
              <Toggle checked={s.smartProtection} onChange={() => set('smartProtection', !s.smartProtection)} />
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: '0 0 4px' }}>{UI_TEXT.SECTIONS.TIME_WINDOW}</h3>
                <p style={{ fontSize: 13, color: 'var(--txt3)', margin: 0 }}>
                  Only send messages during specific hours
                </p>
              </div>
              <Toggle checked={s.timeWindowEnabled} onChange={() => set('timeWindowEnabled', !s.timeWindowEnabled)} />
            </div>
            
            {s.timeWindowEnabled && (
              <div style={{ display: 'flex', gap: 16 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>{UI_TEXT.LABELS.TIME_WINDOW_START}</label>
                  <input
                    type="time"
                    value={s.timeWindowStart}
                    onChange={e => set('timeWindowStart', e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>{UI_TEXT.LABELS.TIME_WINDOW_END}</label>
                  <input
                    type="time"
                    value={s.timeWindowEnd}
                    onChange={e => set('timeWindowEnd', e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: '0 0 4px' }}>{UI_TEXT.LABELS.KEEP_AWAKE}</h3>
                <p style={{ fontSize: 13, color: 'var(--txt3)', margin: 0 }}>
                  Prevent screen sleep while app is running
                </p>
              </div>
              <Toggle checked={s.keepAwakeEnabled} onChange={() => set('keepAwakeEnabled', !s.keepAwakeEnabled)} />
            </div>
          </div>
        </div>
      )}

      {/* Backup Tab */}
      {tab === 'backup' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 16px' }}>{UI_TEXT.SECTIONS.BACKUP_RESTORE}</h3>
            <p style={{ fontSize: 13, color: 'var(--txt3)', marginBottom: 16 }}>
              Download a backup of all your data or restore from a previous backup
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary">
                {UI_TEXT.BUTTONS.BACKUP}
              </button>
              <button className="btn btn-ghost">
                {UI_TEXT.BUTTONS.RESTORE}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
