import { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../contexts/AppContext.jsx';
import { api } from '../api.js';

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

/* ─── Small reusable pieces ────────────────────────────────── */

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
            width: 8, height: 8,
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
    try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
    catch { return iso; }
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

/* ─── Main page ────────────────────────────────────────────── */

export default function AutoRun() {
    const { showToast } = useApp();
    const [cfg, setCfg] = useState(DEFAULTS);
    const [devices, setDevices] = useState([]);
    const [allTemplates, setAllTemplates] = useState([]);
    const [status, setStatus] = useState({ running: false, pendingCount: 0, totalSent: 0, lastSentAt: null, error: null });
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

    if (loading) return (
        <div className="page-content">
            <p style={{ color: 'var(--txt3)' }}>Loading…</p>
        </div>
    );

    return (
        <div className="page-content">

            {/* ── Page Header ── */}
            <div className="page-header" style={{ alignItems: 'flex-start' }}>
                <div>
                    <h1>Auto Run</h1>
                    <p className="page-sub">Automatically send recovery messages to abandoned cart customers</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: cfg.enabled ? 'var(--green)' : 'var(--txt3)', background: 'var(--bg3)', border: `1.5px solid ${cfg.enabled ? 'rgba(37,211,102,.35)' : 'var(--border)'}`, borderRadius: 8, padding: '6px 14px', transition: 'all .25s' }}>
                        <svg
                            width="15" height="15" viewBox="0 0 24 24" fill="none"
                            stroke={cfg.enabled ? 'var(--green)' : 'var(--txt3)'} strokeWidth="2.5"
                            strokeLinecap="round" strokeLinejoin="round"
                            style={{ animation: cfg.enabled ? 'spin 1.4s linear infinite' : 'none', transition: 'stroke .25s', flexShrink: 0 }}
                        >
                            <polyline points="23 4 23 10 17 10"/>
                            <polyline points="1 20 1 14 7 14"/>
                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                        </svg>
                        {cfg.enabled ? 'Auto Run Active' : 'Auto Run Off'}
                    </span>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                </div>
            </div>

            {/* ── Stats Row ── */}
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
                <div className="stat-card" style={{ cursor: 'default' }}>
                    <div className="stat-icon-wrap" style={{ background: cfg.enabled ? 'rgba(37,211,102,.13)' : 'var(--bg3)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={cfg.enabled ? 'var(--green)' : 'var(--txt3)'} strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                    </div>
                    <div>
                        <div className="stat-value" style={{ fontSize: 18, color: cfg.enabled ? 'var(--green)' : 'var(--txt3)' }}>
                            {cfg.enabled ? 'Active' : 'Off'}
                        </div>
                        <div className="stat-label">Status</div>
                    </div>
                </div>

                <div className="stat-card" style={{ cursor: 'default' }}>
                    <div className="stat-icon-wrap" style={{ background: 'rgba(245,166,35,.12)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--orange)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    </div>
                    <div>
                        <div className="stat-value">{status.pendingCount ?? 0}</div>
                        <div className="stat-label">Pending</div>
                    </div>
                </div>

                <div className="stat-card" style={{ cursor: 'default' }}>
                    <div className="stat-icon-wrap" style={{ background: 'rgba(74,158,255,.12)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                    </div>
                    <div>
                        <div className="stat-value">{status.totalSent ?? 0}</div>
                        <div className="stat-label">Total Sent</div>
                    </div>
                </div>

                <div className="stat-card" style={{ cursor: 'default' }}>
                    <div className="stat-icon-wrap" style={{ background: 'var(--bg3)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    </div>
                    <div>
                        <div className="stat-value" style={{ fontSize: 14, letterSpacing: 0 }}>{fmtTime(status.lastSentAt)}</div>
                        <div className="stat-label">Last Sent</div>
                    </div>
                </div>
            </div>

            {/* ── Engine Error Banner ── */}
            {status.error && (
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: 'var(--orange-dim)', border: '1.5px solid rgba(245,166,35,.3)',
                    borderRadius: 10, padding: '11px 16px', marginBottom: 16,
                    fontSize: 13, color: 'var(--orange)',
                }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    {status.error}
                </div>
            )}

            <div className="settings-blocks">

                {/* ── Master Toggle ── */}
                <div className="settings-block">
                    <div className="settings-block-head">
                        <div>
                            <div className="settings-block-title-row">
                                <h3>Enable Auto Run</h3>
                            </div>
                            <p className="settings-block-desc">
                                When on, the engine automatically sends WhatsApp recovery messages to every abandoned cart entry that has not been contacted yet.
                            </p>
                        </div>
                        <Toggle checked={cfg.enabled} onChange={(e) => set('enabled', e.target.checked)} />
                    </div>
                </div>

                {/* ── Content dims when disabled ── */}
                <div style={{ opacity: cfg.enabled ? 1 : 0.5, pointerEvents: cfg.enabled ? 'auto' : 'none', transition: 'opacity .2s', display: 'flex', flexDirection: 'column', gap: 10 }}>

                    {/* ── Abandoned Delay ── */}
                    <div className="settings-block">
                        <div className="settings-block-head">
                            <div>
                                <div className="settings-block-title-row">
                                    <h3>First Message Delay</h3>
                                </div>
                                <p className="settings-block-desc">How many minutes after a cart is marked as abandoned should Auto Run wait before sending the first message.</p>
                            </div>
                        </div>
                        <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                            {DELAY_PRESETS.map((m) => {
                                const active = cfg.abandonedDelayMinutes === m;
                                return (
                                    <button
                                        key={m}
                                        onClick={() => set('abandonedDelayMinutes', m)}
                                        style={{
                                            padding: '7px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${active ? 'rgba(37,211,102,.45)' : 'var(--border)'}`,
                                            background: active ? 'rgba(37,211,102,.08)' : 'var(--bg3)', color: active ? 'var(--green)' : 'var(--txt2)', transition: 'all .15s',
                                        }}
                                    >{m} min</button>
                                );
                            })}
                            <button
                                onClick={() => {
                                    if (DELAY_PRESETS.includes(cfg.abandonedDelayMinutes)) set('abandonedDelayMinutes', 30);
                                }}
                                style={{
                                    padding: '7px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                                    border: `1.5px solid ${!DELAY_PRESETS.includes(cfg.abandonedDelayMinutes) ? 'rgba(74,158,255,.45)' : 'var(--border)'}`,
                                    background: !DELAY_PRESETS.includes(cfg.abandonedDelayMinutes) ? 'rgba(74,158,255,.08)' : 'var(--bg3)',
                                    color: !DELAY_PRESETS.includes(cfg.abandonedDelayMinutes) ? 'var(--blue)' : 'var(--txt2)', transition: 'all .15s',
                                }}
                            >Custom</button>
                        </div>
                        {!DELAY_PRESETS.includes(cfg.abandonedDelayMinutes) && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
                                <input
                                    type="number" min="1" max="1440"
                                    value={cfg.abandonedDelayMinutes}
                                    onChange={(e) => set('abandonedDelayMinutes', Math.max(1, parseInt(e.target.value) || 1))}
                                    style={{ width: 90 }}
                                />
                                <span style={{ fontSize: 13, color: 'var(--txt3)' }}>minutes after abandoned</span>
                            </div>
                        )}
                    </div>

                    {/* ── Device Selection ── */}
                    <div className="settings-block">
                        <div className="settings-block-head">
                            <div>
                                <div className="settings-block-title-row">
                                    <h3>Device Selection</h3>
                                </div>
                                <p className="settings-block-desc">Choose which WhatsApp session sends the recovery messages.</p>
                            </div>
                        </div>

                        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div
                                onClick={() => set('deviceMode', 'rotational')}
                                style={{
                                    display: 'flex', alignItems: 'flex-start', gap: 12,
                                    padding: '13px 16px', borderRadius: 10, cursor: 'pointer',
                                    border: `1.5px solid ${cfg.deviceMode === 'rotational' ? 'rgba(37,211,102,.45)' : 'var(--border)'}`,
                                    background: cfg.deviceMode === 'rotational' ? 'rgba(37,211,102,.06)' : 'var(--bg3)',
                                    transition: 'all .15s',
                                }}
                            >
                                <input
                                    type="radio" name="deviceMode" value="rotational"
                                    checked={cfg.deviceMode === 'rotational'}
                                    onChange={() => set('deviceMode', 'rotational')}
                                    style={{ marginTop: 3, accentColor: 'var(--green)', flexShrink: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                />
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 3 }}>Rotational — all connected sessions</div>
                                    <div style={{ fontSize: 12.5, color: 'var(--txt3)', lineHeight: 1.5 }}>
                                        Round-robin across every connected device. Distributes load and improves deliverability.
                                    </div>
                                </div>
                            </div>

                            <div
                                onClick={() => set('deviceMode', 'selected')}
                                style={{
                                    display: 'flex', alignItems: 'flex-start', gap: 12,
                                    padding: '13px 16px', borderRadius: 10, cursor: 'pointer',
                                    border: `1.5px solid ${cfg.deviceMode === 'selected' ? 'rgba(37,211,102,.45)' : 'var(--border)'}`,
                                    background: cfg.deviceMode === 'selected' ? 'rgba(37,211,102,.06)' : 'var(--bg3)',
                                    transition: 'all .15s',
                                }}
                            >
                                <input
                                    type="radio" name="deviceMode" value="selected"
                                    checked={cfg.deviceMode === 'selected'}
                                    onChange={() => set('deviceMode', 'selected')}
                                    style={{ marginTop: 3, accentColor: 'var(--green)', flexShrink: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                />
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 3 }}>Specific session</div>
                                    <div style={{ fontSize: 12.5, color: 'var(--txt3)', lineHeight: 1.5, marginBottom: cfg.deviceMode === 'selected' ? 10 : 0 }}>
                                        Pin all recovery messages to one specific WhatsApp account.
                                    </div>
                                    {cfg.deviceMode === 'selected' && (
                                        <select
                                            value={cfg.selectedDeviceId || ''}
                                            onChange={(e) => set('selectedDeviceId', e.target.value)}
                                            onClick={(e) => e.stopPropagation()}
                                            style={{ maxWidth: 300 }}
                                        >
                                            <option value="">Select a device…</option>
                                            {devices.map((d) => (
                                                <option key={d.id} value={d.id}>
                                                    {d.name || d.id}{d.status === 'connected' ? ' Connected' : ' Disconnected'}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── Template Selection ── */}
                    <div className="settings-block">
                        <div className="settings-block-head">
                            <div>
                                <div className="settings-block-title-row">
                                    <h3>Recovery Templates</h3>
                                    {enabledCount > 0 && (
                                        <span style={{
                                            padding: '2px 9px', borderRadius: 99, fontSize: 11, fontWeight: 700,
                                            background: 'rgba(37,211,102,.15)', color: 'var(--green)',
                                            border: '1px solid rgba(37,211,102,.3)',
                                        }}>
                                            {enabledCount} enabled
                                        </span>
                                    )}
                                </div>
                                <p className="settings-block-desc">Toggle templates to include in rotation. The engine picks one at random per send.</p>
                            </div>
                        </div>

                        <div style={{ marginTop: 14 }}>
                            {allTemplates.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--txt3)' }}>
                                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ display: 'block', margin: '0 auto 10px', opacity: .35 }}>
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                        <polyline points="14 2 14 8 20 8"/>
                                        <line x1="16" y1="13" x2="8" y2="13"/>
                                    </svg>
                                    <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>No templates yet</div>
                                    <div style={{ fontSize: 12.5 }}>Create a template on the Templates page first.</div>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {allTemplates.map((t) => {
                                        const on = isTemplateEnabled(t.id);
                                        return (
                                            <div
                                                key={t.id}
                                                onClick={() => toggleTemplate(t.id)}
                                                style={{
                                                    display: 'flex', alignItems: 'center', gap: 12,
                                                    padding: '12px 14px', borderRadius: 10, cursor: 'pointer',
                                                    border: `1.5px solid ${on ? 'rgba(37,211,102,.4)' : 'var(--border)'}`,
                                                    background: on ? 'rgba(37,211,102,.06)' : 'var(--bg3)',
                                                    transition: 'all .15s',
                                                }}
                                            >
                                                <div style={{
                                                    width: 36, height: 36, borderRadius: 9, flexShrink: 0,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    background: on ? 'rgba(37,211,102,.13)' : 'var(--bg4)',
                                                }}>
                                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--green)' : 'var(--txt3)'} strokeWidth="2">
                                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                                        <polyline points="14 2 14 8 20 8"/>
                                                    </svg>
                                                </div>

                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                                                        <span style={{ fontWeight: 600, fontSize: 13.5 }}>{t.name || 'Unnamed'}</span>
                                                        <TemplateTypeChip type={t.templateType} />
                                                    </div>
                                                    <div style={{ fontSize: 12.5, color: 'var(--txt3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {String(t.content || t.text || '').slice(0, 90) || 'No content preview'}
                                                    </div>
                                                </div>

                                                <div onClick={(e) => e.stopPropagation()}>
                                                    <Toggle checked={on} onChange={() => toggleTemplate(t.id)} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6, paddingBottom: 28 }}>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ minWidth: 138 }}>
                    {saving ? 'Saving…' : 'Save Changes'}
                </button>
            </div>
        </div>
    );
}
