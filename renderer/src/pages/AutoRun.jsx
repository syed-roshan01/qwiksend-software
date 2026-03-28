import { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../contexts/AppContext.jsx';
import { api } from '../api.js';
import { Skeleton, SkeletonText } from '../components/Skeleton.jsx';

// ═══════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════

const UI_TEXT = {
  PAGE: {
    TITLE: 'Auto Run',
    SUBTITLE: 'Automatically send recovery messages to abandoned cart customers',
  },
  STATUS: {
    ENABLED: 'Running',
    DISABLED: 'Stopped',
    PENDING: (count) => `${count} pending`,
    SENT: (count) => `${count} sent`,
  },
  SECTIONS: {
    SETTINGS: 'Configuration',
    TEMPLATES: 'Message Templates',
    TYPING: 'Typing Simulation',
    TIMING: 'Timing & Intervals',
    STATUS: 'Status',
  },
  LABELS: {
    ENABLE: 'Enable Auto Run',
    DEVICE_MODE: 'Device Mode',
    DEVICE_ROTATIONAL: 'Rotational (Round-robin)',
    DEVICE_SPECIFIC: 'Specific Device',
    DELAY: 'Abandoned Delay',
    DELAY_MINUTES: (n) => `${n} minutes`,
    TYPING_ENABLED: 'Simulate typing',
    TYPING_RANGE: 'Typing duration',
    INTERVAL: 'Message interval',
    BATCH_SIZE: 'Batch size',
    BATCH_REST: 'Batch rest time',
  },
  BUTTONS: {
    SAVE: 'Save Configuration',
    SAVING: 'Saving…',
  },
  TOOLTIPS: {
    DELAY: 'Wait time before marking a checkout as abandoned',
    TYPING: 'Add realistic typing delays before sending',
    INTERVAL: 'Seconds between each message',
  },
};

const DEFAULTS = {
  enabled: false,
  deviceMode: 'rotational',
  selectedDeviceId: '',
  templates: [],
  abandonedDelayMinutes: 10,
  typingEnabled: true,
  typingMin: 3,
  typingMax: 8,
  messageIntervalSeconds: 30,
  batchSize: 10,
  batchRestSeconds: 120,
};

const DELAY_PRESETS = [5, 10, 15, 20];

// ═══════════════════════════════════════════════════════════
// Icons
// ═══════════════════════════════════════════════════════════

const Icons = {
  Sync: ({ spinning }) => (
    <svg 
      width="15" 
      height="15" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round"
      style={{ animation: spinning ? 'spin 1.4s linear infinite' : 'none' }}
    >
      <polyline points="23 4 23 10 17 10"/>
      <polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  Settings: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  Template: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    </svg>
  ),
  Clock: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  Check: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
};

// ═══════════════════════════════════════════════════════════
// Skeleton Components
// ═══════════════════════════════════════════════════════════

function AutoRunSkeleton() {
  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <Skeleton width={120} height={24} style={{ marginBottom: 8 }} />
          <Skeleton width={300} height={14} />
        </div>
        <Skeleton width={100} height={36} />
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        {/* Status Card */}
        <div className="card" style={{ padding: 20 }}>
          <Skeleton width={80} height={16} style={{ marginBottom: 16 }} />
          <div style={{ display: 'flex', gap: 24 }}>
            <Skeleton width={120} height={40} />
            <Skeleton width={120} height={40} />
            <Skeleton width={120} height={40} />
          </div>
        </div>

        {/* Settings Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <Skeleton width={100} height={16} style={{ marginBottom: 16 }} />
            <SkeletonText lines={3} width={['100%', '80%', '60%']} />
          </div>
          <div className="card" style={{ padding: 20 }}>
            <Skeleton width={100} height={16} style={{ marginBottom: 16 }} />
            <SkeletonText lines={3} width={['100%', '80%', '60%']} />
          </div>
        </div>

        {/* Templates */}
        <div className="card" style={{ padding: 20 }}>
          <Skeleton width={120} height={16} style={{ marginBottom: 16 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map(i => (
              <Skeleton key={i} width="100%" height={48} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Components
// ═══════════════════════════════════════════════════════════

function Toggle({ checked, onChange }) {
  return (
    <label className="toggle-switch">
      <input type="checkbox" checked={!!checked} onChange={onChange} />
      <span className="toggle-slider" />
    </label>
  );
}

function PulsingDot({ active }) {
  return (
    <span style={{
      display: 'inline-block',
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: active ? 'var(--green)' : 'var(--txt3)',
      boxShadow: active ? '0 0 6px var(--green)' : 'none',
      animation: active ? 'glow 2s ease-in-out infinite' : 'none',
      flexShrink: 0,
    }} />
  );
}

function fmtTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return iso;
  }
}

function TemplateTypeChip({ type }) {
  if (!type || type === 'text') return null;
  const map = {
    image: { label: 'Image', color: 'var(--blue)' },
    video: { label: 'Video', color: 'var(--purple)' },
    document: { label: 'Doc', color: 'var(--orange)' },
    carousel: { label: 'Carousel', color: 'var(--blue)' },
    poll: { label: 'Poll', color: 'var(--purple)' },
    contact: { label: 'Contact', color: 'var(--green)' },
    location: { label: 'Location', color: 'var(--orange)' },
  };
  const m = map[type] || { label: type, color: 'var(--txt3)' };
  return (
    <span style={{
      display: 'inline-block',
      padding: '1px 8px',
      borderRadius: 99,
      fontSize: 10.5,
      fontWeight: 700,
      background: `${m.color}18`,
      color: m.color,
      border: `1px solid ${m.color}33`,
      textTransform: 'uppercase',
      letterSpacing: '.04em',
    }}>{m.label}</span>
  );
}

// ═══════════════════════════════════════════════════════════
// Main Page
// ═══════════════════════════════════════════════════════════

export default function AutoRun() {
  const { showToast } = useApp();
  const [cfg, setCfg] = useState(DEFAULTS);
  const [devices, setDevices] = useState([]);
  const [allTemplates, setAllTemplates] = useState([]);
  const [status, setStatus] = useState({
    running: false,
    pendingCount: 0,
    totalSent: 0,
    lastSentAt: null,
    error: null,
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const pollRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const [c, devs, tpls] = await Promise.all([
        api.getAutoRunConfig(),
        api.getDevices(),
        api.getTemplates(),
      ]);
      setCfg({ ...DEFAULTS, ...(c || {}) });
      setDevices(Array.isArray(devs) ? devs : []);
      setAllTemplates(Array.isArray(tpls) ? tpls : []);
    } catch (err) {
      showToast('Failed to load: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const refreshStatus = useCallback(async () => {
    try {
      const s = await api.getAutoRunStatus();
      setStatus(s || {});
    } catch (_) {}
  }, []);

  useEffect(() => {
    load();
    refreshStatus();
    pollRef.current = setInterval(refreshStatus, 5_000);
    return () => clearInterval(pollRef.current);
  }, [load, refreshStatus]);

  async function handleSave() {
    setSaving(true);
    try {
      await api.saveAutoRunConfig(cfg);
      showToast(cfg.enabled ? 'Auto Run enabled & saved' : 'Config saved', 'success');
    } catch (err) {
      showToast('Save failed: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function isTemplateEnabled(id) {
    const found = (cfg.templates || []).find((t) => t.templateId === id);
    return found ? found.enabled : false;
  }

  function toggleTemplate(id) {
    setCfg((prev) => {
      const existing = (prev.templates || []).find((t) => t.templateId === id);
      const next = existing
        ? prev.templates.map((t) => t.templateId === id ? { ...t, enabled: !t.enabled } : t)
        : [...(prev.templates || []), { templateId: id, enabled: true }];
      return { ...prev, templates: next };
    });
  }

  function set(field, value) {
    setCfg((prev) => ({ ...prev, [field]: value }));
  }

  const enabledCount = (cfg.templates || []).filter((t) => t.enabled).length;

  if (loading) {
    return <AutoRunSkeleton />;
  }

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header" style={{ alignItems: 'flex-start' }}>
        <div>
          <h1>{UI_TEXT.PAGE.TITLE}</h1>
          <p className="page-sub">{UI_TEXT.PAGE.SUBTITLE}</p>
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0,
        }}>
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12.5,
            color: cfg.enabled ? 'var(--green)' : 'var(--txt3)',
            background: 'var(--bg3)',
            border: `1.5px solid ${cfg.enabled ? 'rgba(37,211,102,.35)' : 'var(--border)'}`,
            borderRadius: 8,
            padding: '6px 14px',
            transition: 'all .25s',
          }}>
            <Icons.Sync spinning={cfg.enabled} />
            {cfg.enabled ? UI_TEXT.STATUS.ENABLED : UI_TEXT.STATUS.DISABLED}
          </span>
        </div>
      </div>

      {/* Status Bar */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: 16 }}>
        <div style={{
          display: 'flex',
          gap: 24,
          flexWrap: 'wrap',
        }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--txt3)', marginBottom: 4 }}>
              Pending
            </div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>
              {status.pendingCount || 0}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--txt3)', marginBottom: 4 }}>
              Total Sent
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>
              {status.totalSent || 0}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--txt3)', marginBottom: 4 }}>
              Last Activity
            </div>
            <div style={{ fontSize: 14, color: 'var(--txt2)' }}>
              {fmtTime(status.lastSentAt)}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        {/* Main Toggle */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>{UI_TEXT.LABELS.ENABLE}</h3>
              <p style={{ fontSize: 13, color: 'var(--txt3)', margin: 0 }}>
                Automatically send recovery messages
              </p>
            </div>
            <Toggle checked={cfg.enabled} onChange={() => set('enabled', !cfg.enabled)} />
          </div>
        </div>

        {/* Settings Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 16,
        }}>
          {/* Device Settings */}
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 14 }}>{UI_TEXT.SECTIONS.SETTINGS}</h3>

            <div className="form-group">
              <label>{UI_TEXT.LABELS.DEVICE_MODE}</label>
              <select
                value={cfg.deviceMode}
                onChange={(e) => set('deviceMode', e.target.value)}
              >
                <option value="rotational">{UI_TEXT.LABELS.DEVICE_ROTATIONAL}</option>
                <option value="specific">{UI_TEXT.LABELS.DEVICE_SPECIFIC}</option>
              </select>
            </div>

            {cfg.deviceMode === 'specific' && (
              <div className="form-group">
                <label>Select Device</label>
                <select
                  value={cfg.selectedDeviceId}
                  onChange={(e) => set('selectedDeviceId', e.target.value)}
                >
                  <option value="">Choose a device</option>
                  {devices.filter(d => d.status === 'connected').map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>{UI_TEXT.LABELS.DELAY}</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {DELAY_PRESETS.map(min => (
                  <button
                    key={min}
                    type="button"
                    className={`btn ${cfg.abandonedDelayMinutes === min ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => set('abandonedDelayMinutes', min)}
                  >
                    {UI_TEXT.LABELS.DELAY_MINUTES(min)}
                  </button>
                ))}
              </div>
              <p style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 6 }}>
                {UI_TEXT.TOOLTIPS.DELAY}
              </p>
            </div>
          </div>

          {/* Timing Settings */}
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 14 }}>{UI_TEXT.SECTIONS.TIMING}</h3>

            <div className="form-group">
              <label>{UI_TEXT.LABELS.INTERVAL}</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="number"
                  value={cfg.messageIntervalSeconds}
                  onChange={(e) => set('messageIntervalSeconds', parseInt(e.target.value) || 30)}
                  min={5}
                  max={300}
                  style={{ width: 80 }}
                />
                <span style={{ color: 'var(--txt3)' }}>seconds</span>
              </div>
            </div>

            <div className="form-group">
              <label>{UI_TEXT.LABELS.BATCH_SIZE}</label>
              <input
                type="number"
                value={cfg.batchSize}
                onChange={(e) => set('batchSize', parseInt(e.target.value) || 10)}
                min={1}
                max={50}
                style={{ width: 80 }}
              />
            </div>

            <div className="form-group">
              <label>{UI_TEXT.LABELS.BATCH_REST}</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="number"
                  value={cfg.batchRestSeconds}
                  onChange={(e) => set('batchRestSeconds', parseInt(e.target.value) || 120)}
                  min={10}
                  max={600}
                  style={{ width: 80 }}
                />
                <span style={{ color: 'var(--txt3)' }}>seconds</span>
              </div>
            </div>
          </div>
        </div>

        {/* Typing Simulation */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>{UI_TEXT.SECTIONS.TYPING}</h3>
              <p style={{ fontSize: 13, color: 'var(--txt3)', margin: 0 }}>
                {UI_TEXT.TOOLTIPS.TYPING}
              </p>
            </div>
            <Toggle checked={cfg.typingEnabled} onChange={() => set('typingEnabled', !cfg.typingEnabled)} />
          </div>

          {cfg.typingEnabled && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Min Duration</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="number"
                    value={cfg.typingMin}
                    onChange={(e) => set('typingMin', parseInt(e.target.value) || 3)}
                    min={1}
                    max={30}
                    style={{ width: 70 }}
                  />
                  <span style={{ color: 'var(--txt3)' }}>sec</span>
                </div>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Max Duration</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="number"
                    value={cfg.typingMax}
                    onChange={(e) => set('typingMax', parseInt(e.target.value) || 8)}
                    min={1}
                    max={30}
                    style={{ width: 70 }}
                  />
                  <span style={{ color: 'var(--txt3)' }}>sec</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Templates */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 14 }}>
            {UI_TEXT.SECTIONS.TEMPLATES}
            <span style={{
              marginLeft: 8,
              fontSize: 12,
              color: enabledCount > 0 ? 'var(--green)' : 'var(--txt3)',
            }}>
              ({enabledCount} enabled)
            </span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {allTemplates.map((tpl) => {
              const enabled = isTemplateEnabled(tpl.id);
              return (
                <div
                  key={tpl.id}
                  onClick={() => toggleTemplate(tpl.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 16px',
                    borderRadius: 8,
                    background: enabled ? 'var(--green-dim)' : 'var(--bg3)',
                    border: `1.5px solid ${enabled ? 'rgba(37,211,102,.3)' : 'var(--border)'}`,
                    cursor: 'pointer',
                    transition: 'all .15s',
                  }}
                >
                  <div style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    background: enabled ? 'var(--green)' : 'var(--bg4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {enabled && <Icons.Check />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 500,
                      fontSize: 13,
                      marginBottom: 2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {tpl.name}
                    </div>
                    <div style={{
                      fontSize: 12,
                      color: 'var(--txt3)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {tpl.body?.substring(0, 60)}...
                    </div>
                  </div>
                  <TemplateTypeChip type={tpl.type} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Save Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving}
            style={{ minWidth: 160 }}
          >
            {saving ? UI_TEXT.BUTTONS.SAVING : UI_TEXT.BUTTONS.SAVE}
          </button>
        </div>
      </div>
    </div>
  );
}
