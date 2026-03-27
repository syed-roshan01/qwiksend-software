import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext.jsx';
import { api } from '../api.js';

const SHORTCUTS = [
    {
        label: 'New Campaign',
        desc: 'Bulk send messages',
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
        to: '/campaigns',
        color: 'var(--orange)',
        dim: 'rgba(245,166,35,.12)',
    },
    {
        label: 'Add Template',
        desc: 'Create message template',
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>,
        to: '/templates',
        color: 'var(--blue)',
        dim: 'rgba(74,158,255,.12)',
    },
    {
        label: 'Add Device',
        desc: 'Connect WhatsApp session',
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>,
        to: '/devices',
        color: 'var(--green)',
        dim: 'rgba(37,211,102,.12)',
    },
    {
        label: 'Shopify Manage',
        desc: 'View abandoned carts',
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>,
        to: '/integrations/shopify/manage',
        color: 'var(--purple)',
        dim: 'rgba(192,132,252,.12)',
    },
    {
        label: 'Auto Run',
        desc: 'Cart recovery engine',
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
        to: '/auto-run',
        color: 'var(--green)',
        dim: 'rgba(37,211,102,.12)',
    },
    {
        label: 'Safety Settings',
        desc: 'Anti-ban & limits',
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
        to: '/settings',
        color: 'rgba(160,160,200,.9)',
        dim: 'rgba(160,160,200,.08)',
    },
];

export default function Dashboard() {
    const navigate = useNavigate();
    const { campaignUpdates } = useApp();

    const [campaigns, setCampaigns]   = useState([]);
    const [templates, setTemplates]   = useState([]);
    const [devices,   setDevices]     = useState([]);
    const [dailyStats, setDailyStats] = useState({ count: 0 });
    const [settings,  setSettings]    = useState({ dailyLimit: 50, dailyLimitEnabled: true });
    const [cartStats, setCartStats]   = useState({ totalAbandoned: 0, messagesSent: 0, recoveredUsers: 0 });

    async function load() {
        try {
            const [campaignList, tplList, deviceList, daily, sett, cart] = await Promise.all([
                api.getCampaigns(),
                api.getTemplates(),
                api.getDevices(),
                api.getDailyStats(),
                api.getSettings(),
                api.getCartRecoveryStats(),
            ]);
            setCampaigns(Array.isArray(campaignList) ? campaignList : []);
            setTemplates(Array.isArray(tplList) ? tplList : []);
            setDevices(Array.isArray(deviceList) ? deviceList : []);
            setDailyStats(daily || { count: 0 });
            setSettings(sett || { dailyLimit: 50, dailyLimitEnabled: true });
            setCartStats(cart || { totalAbandoned: 0, messagesSent: 0, recoveredUsers: 0 });
        } catch { /* no-op */ }
    }

    useEffect(() => { load(); }, []);
    useEffect(() => { if (Object.keys(campaignUpdates || {}).length) load(); }, [campaignUpdates]);

    const activeDevices = devices.filter(d => d.status === 'connected').length;
    const sent    = campaigns.reduce((a, c) => a + (c.messages?.filter(m => m.status === 'sent').length || 0), 0);
    const failed  = campaigns.reduce((a, c) => a + (c.messages?.filter(m => m.status === 'failed').length || 0), 0);
    const total   = sent + failed;
    const successRate = total > 0 ? Math.round((sent / total) * 100) : 0;
    const dailyPct    = settings.dailyLimitEnabled
        ? Math.min(100, Math.round((dailyStats.count / Math.max(1, settings.dailyLimit || 50)) * 100))
        : 0;
    const recoveryRate = cartStats.totalAbandoned > 0
        ? Math.round((cartStats.recoveredUsers / cartStats.totalAbandoned) * 100)
        : 0;

    const recentCampaigns = [...campaigns]
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 5);

    const STATUS_COLOR = { running: 'var(--orange)', completed: 'var(--green)', failed: 'var(--red)', draft: 'var(--txt3)', paused: 'var(--orange)' };

    return (
        <div className="page-content dashpro-page">

            {/* ── Hero ── */}
            <section className="dashpro-hero">
                <div className="dashpro-hero-glow" />
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <p className="dashpro-kicker">Operations Overview</p>
                    <h1 className="dashpro-title">WhatsApp Automation Hub</h1>
                    <p className="dashpro-subtitle">
                        Abandoned-cart recovery, bulk campaigns, and device management — all in one place.
                    </p>
                </div>
            </section>

            {/* ── Metric Cards ── */}
            <section className="dashpro-metrics-grid">
                {[
                    { title: 'Connected Devices', value: activeDevices, sub: `${devices.length} total sessions`, tone: 'green', to: '/devices' },
                    { title: 'Templates',          value: templates.length, sub: 'Message templates', tone: 'blue', to: '/templates' },
                    { title: 'Campaign Success',   value: `${successRate}%`, sub: `${sent} sent · ${failed} failed`, tone: 'orange', to: '/campaigns' },
                    { title: 'Daily Usage',        value: `${dailyPct}%`, sub: `${dailyStats.count} / ${settings.dailyLimit || 50} msgs`, tone: 'purple', to: '/settings' },
                ].map(({ title, value, sub, tone, to }) => (
                    <button key={title} type="button" className={`dashpro-metric dashpro-metric-${tone}`} onClick={() => navigate(to)}>
                        <div className="dashpro-metric-title">{title}</div>
                        <div className="dashpro-metric-value">{value}</div>
                        <div className="dashpro-metric-sub">{sub}</div>
                    </button>
                ))}
            </section>

            {/* ── Quick Access ── */}
            <section>
                <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '.1em', marginBottom: 10 }}>Quick Access</p>
                <div className="dashpro-shortcuts-grid">
                    {SHORTCUTS.map(({ label, desc, icon, to, color, dim }) => (
                        <button key={to} type="button" className="dashpro-shortcut" onClick={() => navigate(to)}>
                            <span className="dashpro-shortcut-icon" style={{ background: dim, color }}>
                                {icon}
                            </span>
                            <span className="dashpro-shortcut-text">
                                <span className="dashpro-shortcut-label">{label}</span>
                                <span className="dashpro-shortcut-desc">{desc}</span>
                            </span>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth="2.5" style={{ flexShrink: 0, opacity: .5 }}><polyline points="9 18 15 12 9 6"/></svg>
                        </button>
                    ))}
                </div>
            </section>

            {/* ── Content Grid ── */}
            <section className="dashpro-content-grid">

                {/* Cart Recovery */}
                <article className="card dashpro-panel">
                    <div className="dashpro-panel-head">
                        <h2>Cart Recovery</h2>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/integrations/shopify/manage')}>
                            Manage →
                        </button>
                    </div>
                    <div className="dashpro-cart-grid">
                        {[
                            { label: 'Abandoned', value: cartStats.totalAbandoned, color: 'var(--orange)' },
                            { label: 'Msgs Sent',  value: cartStats.messagesSent, color: 'var(--blue)' },
                            { label: 'Recovered',  value: cartStats.recoveredUsers, color: 'var(--green)' },
                            { label: 'Rate',        value: `${recoveryRate}%`, color: recoveryRate >= 20 ? 'var(--green)' : 'var(--txt3)' },
                        ].map(({ label, value, color }) => (
                            <div key={label} className="dashpro-mini-card">
                                <p className="dashpro-mini-label">{label}</p>
                                <h3 style={{ color }}>{value}</h3>
                            </div>
                        ))}
                    </div>
                </article>

                {/* Recent Campaigns */}
                <article className="card dashpro-panel">
                    <div className="dashpro-panel-head">
                        <h2>Recent Campaigns</h2>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/campaigns')}>View All</button>
                    </div>
                    {recentCampaigns.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--txt3)', fontSize: 13 }}>
                            No campaigns yet.
                            <div style={{ marginTop: 10 }}>
                                <button className="btn btn-primary btn-sm" onClick={() => navigate('/campaigns')}>Create Campaign</button>
                            </div>
                        </div>
                    ) : (
                        <div className="dashpro-campaign-list">
                            {recentCampaigns.map((c) => {
                                const totalMsgs = c.messages?.length || 0;
                                const sentCount = c.messages?.filter(m => m.status === 'sent').length || 0;
                                const color = STATUS_COLOR[c.status] || 'var(--txt3)';
                                return (
                                    <div key={c.id} className="dashpro-campaign-item">
                                        <div className="dashpro-campaign-main">
                                            <div className="dashpro-campaign-name" title={c.name}>{c.name}</div>
                                            <div className="dashpro-campaign-sub">{sentCount}/{totalMsgs} sent</div>
                                        </div>
                                        <span className="badge" style={{ color, borderColor: `${color}44`, background: `${color}1a`, flexShrink: 0 }}>
                                            {c.status || 'draft'}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </article>
            </section>

            {/* ── Status Bar ── */}
            <section className="card dashpro-footer-strip">
                <div className="dashpro-footer-item">
                    <span className="dashpro-footer-dot dashpro-dot-green" />
                    <p>Active devices: <strong>{activeDevices}</strong></p>
                </div>
                <div className="dashpro-footer-item">
                    <span className="dashpro-footer-dot dashpro-dot-blue" />
                    <p>Messages sent today: <strong>{dailyStats.count}</strong></p>
                </div>
                <div className="dashpro-footer-item">
                    <span className="dashpro-footer-dot dashpro-dot-orange" />
                    <p>Daily limit: <strong>{settings.dailyLimitEnabled ? settings.dailyLimit || 50 : 'Off'}</strong></p>
                </div>
            </section>
        </div>
    );
}
