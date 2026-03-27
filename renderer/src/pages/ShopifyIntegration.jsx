import { useState } from 'react';
import { useApp } from '../contexts/AppContext.jsx';
import CartRecoveryPanel from '../components/integrations/CartRecoveryPanel.jsx';
import { useIntegrationsData } from './integrations/useIntegrationsData.js';
import { api } from '../api.js';

const panelStyle = {
    background: 'var(--bg2)',
    border: '1.5px solid var(--border)',
    borderRadius: 14,
    padding: 16,
    overflow: 'visible',
};

const fieldStyle = {
    width: '100%',
    background: 'var(--bg)',
    border: '1.5px solid var(--border2)',
    borderRadius: 10,
    padding: '10px 12px',
    color: 'var(--txt)',
    fontSize: 13,
};

export default function ShopifyIntegration() {
    const { showToast } = useApp();
    const {
        config,
        stats,
        integrationStatus,
        saving,
        patchSection,
        saveAll,
        refreshStatus,
    } = useIntegrationsData(showToast);

    const [syncingWebhooks, setSyncingWebhooks] = useState(false);
    const [injectingTest, setInjectingTest]     = useState(false);
    const [webhookLogs, setWebhookLogs]         = useState(null);

    const status = integrationStatus.shopify;
    const statusColor = status.state === 'connected' ? 'var(--green)' : status.state === 'connection_failed' ? 'var(--red)' : 'var(--orange)';

    async function syncWebhooks() {
        setSyncingWebhooks(true);
        try {
            const r = await api.syncShopifyWebhooks();
            showToast(`Webhooks synced: ${r.actions?.map(a => `${a.topic} → ${a.action}`).join(', ') || 'done'}`, 'success');
        } catch (e) {
            showToast(e.message || 'Failed to sync webhooks', 'error');
        } finally {
            setSyncingWebhooks(false);
        }
    }

    async function injectTestEvent() {
        setInjectingTest(true);
        try {
            await api.injectShopifyTestEvent();
            showToast('Test checkout event injected — check Checkout Events tab', 'success');
        } catch (e) {
            showToast(e.message || 'Failed to inject test event', 'error');
        } finally {
            setInjectingTest(false);
        }
    }

    async function loadWebhookLogs() {
        try {
            const r = await api.getShopifyWebhookLogs();
            setWebhookLogs(r.items || []);
        } catch {
            showToast('Failed to load webhook logs', 'error');
        }
    }

    return (
        <div className="page-content" style={{ display: 'grid', gap: 16 }}>
            <div className="page-header">
                <div>
                    <h1>Shopify Integration</h1>
                    <p className="page-sub">Enter your store credentials and save — webhooks are registered automatically.</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-ghost" onClick={() => refreshStatus('shopify')}>Test Connection</button>
                    <button className="btn btn-primary" onClick={saveAll} disabled={saving}>{saving ? 'Connecting...' : 'Save & Connect'}</button>
                </div>
            </div>

            <div style={{ ...panelStyle, borderColor: `${statusColor}66` }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--txt3)' }}>Integration Status</div>
                        <div style={{ fontWeight: 700, color: statusColor, marginTop: 4 }}>{status.state === 'connected' ? 'Connected' : status.state === 'connection_failed' ? 'Connection Failed' : 'Not Configured'}</div>
                        <div style={{ fontSize: 12, color: 'var(--txt2)', marginTop: 2 }}>{status.message}{status.detail ? ` - ${status.detail}` : ''}</div>
                    </div>
                    <span className="badge" style={{ color: statusColor, borderColor: `${statusColor}66`, background: `${statusColor}1f` }}>
                        {status.state === 'connected' ? 'Store Connected' : 'Store Not Connected'}
                    </span>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <div style={panelStyle}>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>Abandoned Carts</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>{stats.totalAbandoned}</div>
                </div>
                <div style={panelStyle}>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>Messages Sent</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>{stats.messagesSent}</div>
                </div>
                <div style={panelStyle}>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>Recovered Users</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>{stats.recoveredUsers}</div>
                </div>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>Store Credentials</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                    <div className="form-group">
                        <label>Store URL</label>
                        <input
                            value={config.shopify.storeUrl}
                            onChange={(e) => patchSection('shopify', { storeUrl: e.target.value })}
                            placeholder="https://your-store.myshopify.com"
                            style={fieldStyle}
                        />
                    </div>
                    <div className="form-group">
                        <label>API Access Token</label>
                        <input
                            value={config.shopify.accessToken}
                            onChange={(e) => patchSection('shopify', { accessToken: e.target.value })}
                            placeholder="shpat_..."
                            style={fieldStyle}
                        />
                    </div>
                    <div className="form-group" style={{ gridColumn: '1 / span 2' }}>
                        <label>Webhook Secret (HMAC)</label>
                        <input
                            type="password"
                            value={config.shopify.webhookSecret || ''}
                            onChange={(e) => patchSection('shopify', { webhookSecret: e.target.value })}
                            placeholder="Enter Shopify webhook secret"
                            style={fieldStyle}
                            disabled={!!config.shopify.skipWebhookVerification}
                        />
                        <p style={{ marginTop: 6, fontSize: 12, color: 'var(--txt3)' }}>
                            Used to verify Shopify webhook signatures. This value is used when environment variable is not set.
                        </p>
                        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
                            <input
                                type="checkbox"
                                checked={!!config.shopify.skipWebhookVerification}
                                onChange={(e) => patchSection('shopify', { skipWebhookVerification: e.target.checked })}
                            />
                            <span style={{ fontSize: 12 }}>Skip signature verification (for testing/dev — disable in production)</span>
                        </label>
                    </div>
                </div>

                <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                    <input
                        type="checkbox"
                        checked={!!config.shopify.enabled}
                        onChange={(e) => patchSection('shopify', { enabled: e.target.checked })}
                    />
                    Enable Shopify integration
                </label>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>Tracking Rules</h2>
                <p style={{ marginBottom: 10 }}>Configure abandoned-checkout tracking. Message sending is managed from Campaigns.</p>
            </div>

            <CartRecoveryPanel
                cartRecovery={config.cartRecovery}
                onChange={(patch) => patchSection('cartRecovery', patch)}
            />

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>Management</h2>
                <p style={{ marginBottom: 0 }}>
                    Use Manage on the Integrations page to view Checkout Events and Abandoned Checkouts tables.
                </p>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 6 }}>Advanced / Troubleshooting</h2>
                <p style={{ marginBottom: 12, fontSize: 12, color: 'var(--txt3)' }}>
                    Webhooks are synced automatically every time you save settings. Use these tools only if events are not arriving — "Force Sync" re-registers webhooks with the current tunnel URL, "Inject Test Event" creates a dummy checkout to verify the pipeline.
                </p>
                {config.publicAppUrl && (
                    <p style={{ marginBottom: 12, fontSize: 12, color: 'var(--txt3)' }}>
                        Active endpoint: <code style={{ background: 'var(--bg)', padding: '2px 6px', borderRadius: 4 }}>{config.publicAppUrl}/api/integrations/shopify/webhook</code>
                    </p>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                    <button className="btn btn-ghost" onClick={syncWebhooks} disabled={syncingWebhooks}>
                        {syncingWebhooks ? 'Syncing...' : 'Force Sync Webhooks'}
                    </button>
                    <button className="btn btn-ghost" onClick={injectTestEvent} disabled={injectingTest}>
                        {injectingTest ? 'Injecting...' : 'Inject Test Event'}
                    </button>
                    <button className="btn btn-ghost" onClick={loadWebhookLogs}>
                        Show Webhook Log
                    </button>
                </div>
                {webhookLogs !== null && (
                    <div style={{ overflowX: 'auto' }}>
                        {webhookLogs.length === 0 ? (
                            <p style={{ fontSize: 12, color: 'var(--txt3)' }}>No webhooks received yet.</p>
                        ) : (
                            <table className="data-table" style={{ fontSize: 12 }}>
                                <thead>
                                    <tr><th>Time</th><th>Topic</th><th>ID</th><th>Action / Error</th></tr>
                                </thead>
                                <tbody>
                                    {webhookLogs.slice(0, 20).map((log, i) => (
                                        <tr key={i}>
                                            <td style={{ whiteSpace: 'nowrap' }}>{new Date(log.at).toLocaleTimeString()}</td>
                                            <td>{log.topic || '-'}</td>
                                            <td style={{ fontFamily: 'monospace' }}>{log.externalId || '-'}</td>
                                            <td style={{ color: log.ok ? 'var(--green)' : 'var(--red)' }}>
                                                {log.action || log.reason || log.warning || (log.ok ? 'ok' : 'error')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
