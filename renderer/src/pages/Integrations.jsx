import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext.jsx';
import { api } from '../api.js';
import { Skeleton, SkeletonCard } from '../components/Skeleton.jsx';

// ═══════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════

const UI_TEXT = {
  PAGE: {
    TITLE: 'Integrations',
    SUBTITLE: 'Connect your e-commerce platforms to enable abandoned cart recovery',
  },
  BUTTONS: {
    CONNECT: 'Connect',
    MANAGE: 'Manage Dashboard',
    DISCONNECT: 'Disconnect',
    REFRESH: 'Refresh',
  },
  STATUS: {
    CONNECTED: 'Connected',
    NOT_CONNECTED: 'Not Connected',
    ERROR: 'Connection Error',
  },
};

// ═══════════════════════════════════════════════════════════
// Icons
// ═══════════════════════════════════════════════════════════

const Icons = {
  Shopify: () => (
    <img 
      src="/shopify-logo.png" 
      alt="Shopify" 
      style={{ width: 40, height: 40, objectFit: 'contain' }}
    />
  ),
  WooCommerce: () => (
    <img 
      src="/woocommerce-logo.svg" 
      alt="WooCommerce" 
      style={{ width: 40, height: 40, objectFit: 'contain' }}
    />
  ),
  Check: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Alert: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="8" x2="12" y2="12"/>
      <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  ),
  ArrowRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"/>
      <polyline points="12 5 19 12 12 19"/>
    </svg>
  ),
  Refresh: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10"/>
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
    </svg>
  ),
};

// ═══════════════════════════════════════════════════════════
// Skeleton
// ═══════════════════════════════════════════════════════════

function IntegrationsSkeleton() {
  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <Skeleton width={140} height={24} style={{ marginBottom: 8 }} />
          <Skeleton width={300} height={14} />
        </div>
      </div>
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <SkeletonCard rows={4} />
        <SkeletonCard rows={4} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Components
// ═══════════════════════════════════════════════════════════

function IntegrationCard({ provider, onConnect, onManage }) {
  const isConnected = provider.status?.state === 'connected';
  const hasError = provider.status?.state === 'connection_failed';
  
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {/* Header with Icon and Status */}
      <div style={{ 
        padding: '20px 24px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 16,
      }}>
        <div style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: isConnected ? 'var(--green-dim)' : 'var(--bg3)',
          color: isConnected ? 'var(--green)' : 'var(--txt2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          {provider.key === 'shopify' ? <Icons.Shopify /> : <Icons.WooCommerce />}
        </div>
        
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 4,
          }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>{provider.title}</h3>
            {isConnected && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 600,
                background: 'var(--green-dim)',
                color: 'var(--green)',
              }}>
                <Icons.Check />
                {UI_TEXT.STATUS.CONNECTED}
              </span>
            )}
            {hasError && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 600,
                background: 'var(--red-dim)',
                color: 'var(--red)',
              }}>
                <Icons.Alert />
                {UI_TEXT.STATUS.ERROR}
              </span>
            )}
          </div>
          <p style={{ 
            margin: 0, 
            fontSize: 13, 
            color: 'var(--txt2)',
            lineHeight: 1.5,
          }}>
            {provider.subtitle}
          </p>
        </div>
      </div>
      
      {/* Body */}
      <div style={{ padding: '16px 24px' }}>
        {provider.status?.message && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: 'var(--bg3)',
            fontSize: 12,
            color: 'var(--txt2)',
            marginBottom: 16,
          }}>
            {provider.status.message}
          </div>
        )}
        
        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          {!isConnected ? (
            <button 
              className="btn btn-primary"
              onClick={onConnect}
              style={{ flex: 1 }}
            >
              {UI_TEXT.BUTTONS.CONNECT}
            </button>
          ) : (
            <>
              <button 
                className="btn btn-primary"
                onClick={onManage}
                style={{ flex: 1 }}
              >
                {UI_TEXT.BUTTONS.MANAGE}
                <Icons.ArrowRight />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Main Page
// ═══════════════════════════════════════════════════════════

export default function Integrations() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [integrationStatus, setIntegrationStatus] = useState({
    shopify: { state: 'not_connected' },
    woocommerce: { state: 'not_connected' },
  });
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const [shopifyStatus, wooStatus] = await Promise.all([
        api.getShopifyIntegrationStatus?.().catch(() => ({ connected: false })),
        api.getWooIntegrationStatus?.().catch(() => ({ connected: false })),
      ]);
      
      setIntegrationStatus({
        shopify: { 
          state: shopifyStatus?.connected ? 'connected' : 'not_connected',
          message: shopifyStatus?.message || (shopifyStatus?.connected ? 'Connected' : 'Not connected'),
        },
        woocommerce: { 
          state: wooStatus?.connected ? 'connected' : 'not_connected',
          message: wooStatus?.message || (wooStatus?.connected ? 'Connected' : 'Not connected'),
        },
      });
    } catch (e) {
      showToast('Failed to fetch integration status', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Refresh every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const providers = [
    {
      key: 'shopify',
      title: 'Shopify',
      subtitle: 'Connect your Shopify store to automatically recover abandoned checkouts via WhatsApp. Sync orders, track events, and send personalized recovery messages.',
      connectRoute: '/integrations/shopify',
      manageRoute: '/integrations/shopify/manage',
      status: integrationStatus.shopify,
    },
    {
      key: 'woocommerce',
      title: 'WooCommerce',
      subtitle: 'Integrate with WooCommerce to capture abandoned carts and send automated recovery campaigns. Supports custom checkout fields and order tracking.',
      connectRoute: '/integrations/woocommerce',
      manageRoute: '/integrations/woocommerce/manage',
      status: integrationStatus.woocommerce,
    },
  ];

  if (loading) {
    return <IntegrationsSkeleton />;
  }

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>{UI_TEXT.PAGE.TITLE}</h1>
          <p className="page-sub">{UI_TEXT.PAGE.SUBTITLE}</p>
        </div>
        <button 
          className="btn btn-ghost btn-sm" 
          onClick={fetchStatus}
        >
          <Icons.Refresh />
          {UI_TEXT.BUTTONS.REFRESH}
        </button>
      </div>

      {/* Provider Cards */}
      <div style={{ 
        display: 'grid', 
        gap: 16, 
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        alignItems: 'start',
      }}>
        {providers.map((provider) => (
          <IntegrationCard
            key={provider.key}
            provider={provider}
            onConnect={() => navigate(provider.connectRoute)}
            onManage={() => navigate(provider.manageRoute)}
          />
        ))}
      </div>
    </div>
  );
}
