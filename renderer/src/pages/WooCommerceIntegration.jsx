import { useApp } from '../contexts/AppContext.jsx';
import CartRecoveryPanel from '../components/integrations/CartRecoveryPanel.jsx';
import { useIntegrationsData } from './integrations/useIntegrationsData.js';
import { Skeleton } from '../components/Skeleton.jsx';

const UI_TEXT = {
    pageTitle: 'WooCommerce Integration',
    pageSubtitle: 'Simple setup: save WooCommerce keys, test connection, then add webhook URL.',
    testConnection: 'Test Connection',
    saveSettings: 'Save WooCommerce Settings',
    saving: 'Saving...',
    integrationStatus: 'Integration Status',
    connected: 'Connected',
    connectionFailed: 'Connection Failed',
    notConfigured: 'Not Configured',
    storeConnected: 'Store Connected',
    storeNotConnected: 'Store Not Connected',
    abandonedCarts: 'Abandoned Carts',
    messagesSent: 'Messages Sent',
    recoveredUsers: 'Recovered Users',
    step1Credentials: 'Step 1: Store Credentials',
    publicAppUrl: 'Public App URL (for webhook generation)',
    publicAppUrlPlaceholder: 'https://your-public-domain.com or https://xxxxx.ngrok-free.app',
    generateUrl: 'Generate URL',
    generating: 'Generating...',
    publicAppUrlHint: 'Use tunnel URL for local WooCommerce testing. Use your real domain in production.',
    siteUrl: 'Site URL',
    siteUrlPlaceholder: 'https://store.example.com',
    consumerKey: 'Consumer Key',
    consumerKeyPlaceholder: 'ck_...',
    consumerSecret: 'Consumer Secret',
    consumerSecretPlaceholder: 'cs_...',
    enableWooCommerce: 'Enable WooCommerce integration',
    step2Webhook: 'Step 2: Webhook Setup',
    webhookHint: 'Point your WooCommerce abandoned-cart event to:',
    copy: 'Copy',
    copied: '{label} copied',
    failedToCopy: 'Failed to copy URL',
    step3Tracking: 'Step 3: Tracking Rules',
    trackingRulesHint: 'Configure abandoned-checkout tracking. Message sending is managed from Campaigns.',
    management: 'Management',
    managementHint: 'Use Manage on the Integrations page to view Checkout Events and Abandoned Checkouts tables.',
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

export default function WooCommerceIntegration() {
    const { showToast } = useApp();
    const {
        config,
        stats,
        integrationStatus,
        saving,
        generatingPublicUrl,
        webhookBase,
        patchSection,
        saveAll,
        generatePublicAppUrl,
        refreshStatus,
    } = useIntegrationsData(showToast);

    const status = integrationStatus.woocommerce;
    const statusColor = status.state === 'connected' ? 'var(--green)' : status.state === 'connection_failed' ? 'var(--red)' : 'var(--orange)';
    const wooWebhook = `${webhookBase}/woocommerce/webhook`;

    async function copyToClipboard(value, label) {
        try {
            await navigator.clipboard.writeText(value);
            showToast(UI_TEXT.copied.replace('{label}', label), 'success');
        } catch {
            showToast(UI_TEXT.failedToCopy, 'error');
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
                    <button className="btn btn-ghost" onClick={() => refreshStatus('woocommerce')}>{UI_TEXT.testConnection}</button>
                    <button className="btn btn-primary" onClick={saveAll} disabled={saving}>{saving ? UI_TEXT.saving : UI_TEXT.saveSettings}</button>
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
                <h2 style={{ marginBottom: 10 }}>{UI_TEXT.step1Credentials}</h2>
                <div className="form-group">
                    <label>{UI_TEXT.publicAppUrl}</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center' }}>
                        <input
                            value={config.publicAppUrl || ''}
                            onChange={(e) => patchSection('publicAppUrl', e.target.value)}
                            placeholder={UI_TEXT.publicAppUrlPlaceholder}
                            style={fieldStyle}
                        />
                        <button
                            className="btn btn-ghost"
                            type="button"
                            onClick={generatePublicAppUrl}
                            disabled={generatingPublicUrl}
                        >
                            {generatingPublicUrl ? UI_TEXT.generating : UI_TEXT.generateUrl}
                        </button>
                    </div>
                    <p style={{ marginTop: 6, fontSize: 12, color: 'var(--txt3)' }}>
                        {UI_TEXT.publicAppUrlHint}
                    </p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                    <div className="form-group">
                        <label>{UI_TEXT.siteUrl}</label>
                        <input
                            value={config.woocommerce.siteUrl}
                            onChange={(e) => patchSection('woocommerce', { siteUrl: e.target.value })}
                            placeholder={UI_TEXT.siteUrlPlaceholder}
                            style={fieldStyle}
                        />
                    </div>
                    <div className="form-group">
                        <label>{UI_TEXT.consumerKey}</label>
                        <input
                            value={config.woocommerce.consumerKey}
                            onChange={(e) => patchSection('woocommerce', { consumerKey: e.target.value })}
                            placeholder={UI_TEXT.consumerKeyPlaceholder}
                            style={fieldStyle}
                        />
                    </div>
                    <div className="form-group" style={{ gridColumn: '1 / span 2' }}>
                        <label>{UI_TEXT.consumerSecret}</label>
                        <input
                            value={config.woocommerce.consumerSecret}
                            onChange={(e) => patchSection('woocommerce', { consumerSecret: e.target.value })}
                            placeholder={UI_TEXT.consumerSecretPlaceholder}
                            style={fieldStyle}
                        />
                    </div>
                </div>

                <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                        type="checkbox"
                        checked={!!config.woocommerce.enabled}
                        onChange={(e) => patchSection('woocommerce', { enabled: e.target.checked })}
                    />
                    {UI_TEXT.enableWooCommerce}
                </label>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>{UI_TEXT.step2Webhook}</h2>
                <p style={{ marginBottom: 8 }}>{UI_TEXT.webhookHint}</p>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13 }}>{wooWebhook}</span>
                    <button className="btn btn-ghost btn-xs" onClick={() => copyToClipboard(wooWebhook, 'WooCommerce webhook URL')}>{UI_TEXT.copy}</button>
                </div>
            </div>

            <div style={panelStyle}>
                <h2 style={{ marginBottom: 10 }}>{UI_TEXT.step3Tracking}</h2>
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
        </div>
    );
}
