import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext.jsx';
import RecentCartEvents from '../components/integrations/RecentCartEvents.jsx';
import AbandonedCartsList from '../components/integrations/AbandonedCartsList.jsx';
import { useIntegrationsData } from './integrations/useIntegrationsData.js';
import { api } from '../api.js';
import { Skeleton } from '../components/Skeleton.jsx';

const UI_TEXT = {
    management: '{title} Management',
    pageSubtitle: 'Track checkout events and abandoned checkouts separately.',
    backToSetup: 'Back To Setup',
    checkoutEvents: 'Checkout Events ({count})',
    abandonedCheckouts: 'Abandoned Checkouts ({count})',
    recovered: 'Recovered ({count})',
    autoRunActive: 'Auto Run Active',
    autoRunOff: 'Auto Run Off',
    entriesHint: 'Entries move from Checkout Events to Abandoned Checkouts after worker validation. Converted orders appear in Recovered.',
    loading: 'Loading...',
};

const panelStyle = {
    background: 'var(--bg2)',
    border: '1.5px solid var(--border)',
    borderRadius: 14,
    padding: 16,
    overflow: 'visible',
};

export default function IntegrationManagement({ source = 'shopify', title = 'Integration' }) {
    const navigate = useNavigate();
    const { showToast } = useApp();
    const [activeListTab, setActiveListTab] = useState('events');
    const { config, checkoutEvents, abandonedEntries, markRecovered, moveToAbandoned } = useIntegrationsData(showToast);
    const [autoRunEnabled, setAutoRunEnabled] = useState(false);
    const [autoRunConfig, setAutoRunConfig] = useState({ abandonedDelayMinutes: 10 });

    useEffect(() => {
        api.getAutoRunConfig().then(c => { 
            if (c) {
                setAutoRunEnabled(!!c.enabled);
                setAutoRunConfig(c);
            }
        }).catch(() => {});
    }, []);

    const sourceKey = String(source || '').toLowerCase();

    const sourceEvents = useMemo(
        () => checkoutEvents.filter((entry) => String(entry.source || '').toLowerCase() === sourceKey),
        [checkoutEvents, sourceKey]
    );

    const sourceAbandoned = useMemo(
        () => abandonedEntries.filter((entry) => String(entry.source || '').toLowerCase() === sourceKey),
        [abandonedEntries, sourceKey]
    );

    const sourceRecovered = useMemo(
        () => abandonedEntries.filter((entry) => 
            String(entry.source || '').toLowerCase() === sourceKey && entry.status === 'recovered'
        ),
        [abandonedEntries, sourceKey]
    );

    return (
        <div className="page-content" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="page-header">
                <div>
                    <h1>{UI_TEXT.management.replace('{title}', title)}</h1>
                    <p className="page-sub">{UI_TEXT.pageSubtitle}</p>
                </div>
                <button className="btn btn-ghost" type="button" onClick={() => navigate(`/integrations/${sourceKey}`)}>
                    {UI_TEXT.backToSetup}
                </button>
            </div>

            <div style={panelStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <button
                        className={`btn ${activeListTab === 'events' ? 'btn-primary' : 'btn-ghost'}`}
                        type="button"
                        onClick={() => setActiveListTab('events')}
                    >
                        {UI_TEXT.checkoutEvents.replace('{count}', sourceEvents.length)}
                    </button>
                    <button
                        className={`btn ${activeListTab === 'abandoned' ? 'btn-primary' : 'btn-ghost'}`}
                        type="button"
                        onClick={() => setActiveListTab('abandoned')}
                    >
                        {UI_TEXT.abandonedCheckouts.replace('{count}', sourceAbandoned.length - sourceRecovered.length)}
                    </button>
                    <button
                        className={`btn ${activeListTab === 'recovered' ? 'btn-primary' : 'btn-ghost'}`}
                        type="button"
                        onClick={() => setActiveListTab('recovered')}
                    >
                        {UI_TEXT.recovered.replace('{count}', sourceRecovered.length)}
                    </button>

                    <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: autoRunEnabled ? 'var(--green)' : 'var(--txt3)', background: 'var(--bg3)', border: `1.5px solid ${autoRunEnabled ? 'rgba(37,211,102,.35)' : 'var(--border)'}`, borderRadius: 8, padding: '6px 14px', transition: 'all .25s', flexShrink: 0 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                            stroke={autoRunEnabled ? 'var(--green)' : 'var(--txt3)'} strokeWidth="2.5"
                            strokeLinecap="round" strokeLinejoin="round"
                            style={{ animation: autoRunEnabled ? 'spin 1.4s linear infinite' : 'none', transition: 'stroke .25s', flexShrink: 0 }}
                        >
                            <polyline points="23 4 23 10 17 10"/>
                            <polyline points="1 20 1 14 7 14"/>
                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                        </svg>
                        {autoRunEnabled ? UI_TEXT.autoRunActive : UI_TEXT.autoRunOff}
                    </span>
                </div>
                <p style={{ marginTop: 10, marginBottom: 0, fontSize: 12, color: 'var(--txt3)' }}>
                    {UI_TEXT.entriesHint}
                </p>
            </div>

            {activeListTab === 'events'
                ? <RecentCartEvents entries={sourceEvents} onMarkRecovered={markRecovered} onMoveToAbandoned={moveToAbandoned} delayMinutes={autoRunConfig?.abandonedDelayMinutes || 10} />
                : activeListTab === 'recovered'
                ? <AbandonedCartsList entries={sourceRecovered} onMarkRecovered={markRecovered} />
                : <AbandonedCartsList entries={sourceAbandoned.filter(e => e.status !== 'recovered')} onMarkRecovered={markRecovered} />}
        </div>
    );
}
