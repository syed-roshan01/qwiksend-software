import { useState } from 'react';
import { useApp } from '../contexts/AppContext.jsx';
import CartRecoveryPanel from '../components/integrations/CartRecoveryPanel.jsx';
import { useIntegrationsData } from './integrations/useIntegrationsData.js';
import { api } from '../api.js';
import { Skeleton } from '../components/Skeleton.jsx';

const UI_TEXT = {
    pageTitle: 'Shopify Integration',
    pageSubtitle: 'Enter your store credentials and save — webhooks are registered automatically.',
    testConnection: 'Test Connection',
    saveAndConnect: 'Save & Connect',
    connecting: 'Connecting...',
    integrationStatus: 'Integration Status',
    connected: 'Connected',
    connectionFailed: 'Connection Failed',
    notConfigured: 'Not Configured',
    storeConnected: 'Store Connected',
    storeNotConnected: 'Store Not Connected',
    abandonedCarts: 'Abandoned Carts',
    messagesSent: 'Messages Sent',
    recoveredUsers: 'Recovered Users',
    storeCredentials: 'Store Credentials',
    storeUrl: 'Store URL',
    storeUrlPlaceholder: 'https://your-store.myshopify.com',
    apiAccessToken: 'API Access Token',
    apiAccessTokenPlaceholder: 'shpat_...',
    webhookSecret: 'Webhook Secret (HMAC)',
    webhookSecretPlaceholder: 'Enter Shopify webhook secret',
    webhookSecretHint: 'Used to verify Shopify webhook signatures. This value is used when environment variable is not set.',
    skipVerification: 'Skip signature verification (for testing/dev — disable in production)',
    enableShopify: 'Enable Shopify integration',
    trackingRules: 'Tracking Rules',
    trackingRulesHint: 'Configure abandoned-checkout tracking. Message sending is managed from Campaigns.',
    management: 'Management',
    managementHint: 'Use Manage on the Integrations page to view Checkout Events and Abandoned Checkouts tables.',
    advanced: 'Advanced / Troubleshooting',
    advancedHint: 'Webhooks are synced automatically every time you save settings. Use these tools only if events are not arriving — "Force Sync" re-registers webhooks with the current tunnel URL, "Inject Test Event" creates a dummy checkout to verify the pipeline.',
    activeEndpoint: 'Active endpoint:',
    forceSyncWebhooks: 'Force Sync Webhooks',
    syncing: 'Syncing...',
    injectTestEvent: 'Inject Test Event',
    injecting: 'Injecting...',
    showWebhookLog: 'Show Webhook Log',
    noWebhooks: 'No webhooks received yet.',
    webhooksSynced: 'Webhooks synced: {actions}',
    failedToSyncWebhooks: 'Failed to sync webhooks',
    testEventInjected: 'Test checkout event injected — check Checkout Events tab',
    failedToInjectTestEvent: 'Failed to inject test event',
    failedToLoadWebhookLogs: 'Failed to load webhook logs',
    settingsSaved: 'Integration settings saved',
    settingsSavedWithWebhooks: 'Settings saved & webhooks configured automatically',
    failedToSaveSettings: 'Failed to save settings',
    loading: 'Loading...',
};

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
            showToast(UI_TEXT.webhooksSynced.replace('{actions}', r.actions?.map(a => `${a.topic} → ${a.action}`).join(', ') || 'done'), 'success');
        } catch (e) {
            showToast(e.message || UI_TEXT.failedToSyncWebhooks, 'error');
        } finally {
            setSyncingWebhooks(false);
        }
    }

    async function injectTestEvent() {
        setInjectingTest(true);
        try {
            await api.injectShopifyTestEvent();
            showToast(UI_TEXT.testEventInjected, 'success');
        } catch (e) {
            showToast(e.message || UI_TEXT.failedToInjectTestEvent, 'error');
        } finally {
            setInjectingTest(false);
        }
    }

    async function loadWebhookLogs() {
        try {
            const r = await api.getShopifyWebhookLogs();
            setWebhookLogs(r.items || []);
        } catch {
            showToast(UI_TEXT.failedToLoadWebhookLogs, 'error');
        }
    }

    return (
        <div className="page-content" style={{ display: 'grid', gap: 16 }}>
            <div className="page-header">
                <div>
                    <h1>{UI_TEXT.pageTitle}</h1>
                    <p className="page-sub">{UI_TEXT.pageSubtitle}</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-ghost" onClick={() => refreshStatus('shopify')}>{UI_TEXT.testConnection}</button>
                    <button className="btn btn-primary" onClick={saveAll} disabled={saving}>{saving ? UI_TEXT.connecting : UI_TEXT.saveAndConnect}</button>
                </div>
            </div>

            <div style={{ ...panelStyle, borderColor: `${statusColor}66` }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{UI_TEXT.integrationStatus}</div>
                        <div style={{ fontWeight: 700, color: statusColor, marginTop: 4 }}>{status.state === 'connected' ? UI_TEXT.connected : status.state === 'connection_failed' ? UI_TEXT.connectionFailed : UI_TEXT.notConfigured}</div>
                        <div style={{ fontSize: 12, color: 'var(--txt2)', marginTop: 2 }}>{status.message}{status.detail ? ` - ${status.detail}` : ''}</div>
                    </div>
                    <span className="badge" style={{ color: statusColor, borderColor: `${statusColor}66`, background: `${statusColor}1f` }}>
                        {status.state === 'connected' ? UI_TEXT.storeConnected : UI_TEXT.storeNotConnected}
                    </span>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <div style={panelStyle}>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{UI_TEXT.abandonedCarts}</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>{stats.totalAbandoned}</div>
                </div>
                <div style={panelStyle}>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{UI_TEXT.messagesSent}</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>{stats.messagesSent}</div>
                </div>
                <div style={panelStyle}>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{UI_TEXT.recoveredUsers}</div>
                    <div style={{ fontSize: 24, fontWeight: 800 }}>{stats.recoveredUsers}</div>
                </div>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>{UI_TEXT.storeCredentials}</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                    <div className="form-group">
                        <label>{UI_TEXT.storeUrl}</label>
                        <input
                            value={config.shopify.storeUrl}
                            onChange={(e) => patchSection('shopify', { storeUrl: e.target.value })}
                            placeholder={UI_TEXT.storeUrlPlaceholder}
                            style={fieldStyle}
                        />
                    </div>
                    <div className="form-group">
                        <label>{UI_TEXT.apiAccessToken}</label>
                        <input
                            value={config.shopify.accessToken}
                            onChange={(e) => patchSection('shopify', { accessToken: e.target.value })}
                            placeholder={UI_TEXT.apiAccessTokenPlaceholder}
                            style={fieldStyle}
                        />
                    </div>
                    <div className="form-group" style={{ gridColumn: '1 / span 2' }}>
                        <label>{UI_TEXT.webhookSecret}</label>
                        <input
                            type="password"
                            value={config.shopify.webhookSecret || ''}
                            onChange={(e) => patchSection('shopify', { webhookSecret: e.target.value })}
                            placeholder={UI_TEXT.webhookSecretPlaceholder}
                            style={fieldStyle}
                            disabled={!!config.shopify.skipWebhookVerification}
                        />
                        <p style={{ marginTop: 6, fontSize: 12, color: 'var(--txt3)' }}>
                            {UI_TEXT.webhookSecretHint}
                        </p>
                        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
                            <input
                                type="checkbox"
                                checked={!!config.shopify.skipWebhookVerification}
                                onChange={(e) => patchSection('shopify', { skipWebhookVerification: e.target.checked })}
                            />
                            <span style={{ fontSize: 12 }}>{UI_TEXT.skipVerification}</span>
                        </label>
                    </div>
                </div>

                <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                    <input
                        type="checkbox"
                        checked={!!config.shopify.enabled}
                        onChange={(e) => patchSection('shopify', { enabled: e.target.checked })}
                    />
                    {UI_TEXT.enableShopify}
                </label>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>{UI_TEXT.trackingRules}</h2>
                <p style={{ marginBottom: 10 }}>{UI_TEXT.trackingRulesHint}</p>
            </div>

            <CartRecoveryPanel
                cartRecovery={config.cartRecovery}
                onChange={(patch) => patchSection('cartRecovery', patch)}
            />

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>{UI_TEXT.management}</h2>
                <p style={{ marginBottom: 0 }}>
                    {UI_TEXT.managementHint}
                </p>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 6 }}>{UI_TEXT.advanced}</h2>
                <p style={{ marginBottom: 12, fontSize: 12, color: 'var(--txt3)' }}>
                    {UI_TEXT.advancedHint}
                </p>
                {config.publicAppUrl && (
                    <p style={{ marginBottom: 12, fontSize: 12, color: 'var(--txt3)' }}>
                        {UI_TEXT.activeEndpoint} <code style={{ background: 'var(--bg)', padding: '2px 6px', borderRadius: 4 }}>{config.publicAppUrl}/api/integrations/shopify/webhook</code>
                    </p>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                    <button className="btn btn-ghost" onClick={syncWebhooks} disabled={syncingWebhooks}>
                        {syncingWebhooks ? UI_TEXT.syncing : UI_TEXT.forceSyncWebhooks}
                    </button>
                    <button className="btn btn-ghost" onClick={injectTestEvent} disabled={injectingTest}>
                        {injectingTest ? UI_TEXT.injecting : UI_TEXT.injectTestEvent}
                    </button>
                    <button className="btn btn-ghost" onClick={loadWebhookLogs}>
                        {UI_TEXT.showWebhookLog}
                    </button>
                </div>
                {webhookLogs !== null && (
                    <div style={{ overflowX: 'auto' }}>
                        {webhookLogs.length === 0 ? (
                            <p style={{ fontSize: 12, color: 'var(--txt3)' }}>{UI_TEXT.noWebhooks}</p>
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
