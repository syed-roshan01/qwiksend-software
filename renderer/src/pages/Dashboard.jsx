import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext.jsx';
import { api } from '../api.js';
import { SkeletonMetric, SkeletonCard, PageLoader } from '../components/Skeleton.jsx';

// ═══════════════════════════════════════════════════════════
// Constants - No hardcoded strings
// ═══════════════════════════════════════════════════════════

const ROUTES = {
  DASHBOARD: '/dashboard',
  DEVICES: '/devices',
  TEMPLATES: '/templates',
  CAMPAIGNS: '/campaigns',
  SETTINGS: '/settings',
  INTEGRATIONS_SHOPIFY_MANAGE: '/integrations/shopify/manage',
  AUTO_RUN: '/auto-run',
};

const UI_TEXT = {
  HERO: {
    KICKER: 'Overview',
    TITLE: 'Dashboard',
    SUBTITLE: 'Monitor your WhatsApp automation performance and recovery metrics',
  },
  SECTIONS: {
    METRICS: 'Key Metrics',
    QUICK_ACTIONS: 'Quick Actions',
    CART_RECOVERY: 'Cart Recovery',
    CAMPAIGNS: 'Recent Campaigns',
  },
  CART_RECOVERY: {
    ABANDONED: 'Abandoned',
    MESSAGES_SENT: 'Messages Sent',
    RECOVERED: 'Recovered',
    RECOVERY_RATE: 'Recovery Rate',
    PROGRESS_LABEL: 'Recovery progress',
    MANAGE_BUTTON: 'Manage',
  },
  CAMPAIGNS: {
    VIEW_ALL: 'View All',
    EMPTY_TITLE: 'No campaigns yet',
    EMPTY_SUBTITLE: 'Create your first campaign to start sending messages',
    CREATE_BUTTON: 'Create Campaign',
  },
  FOOTER: {
    ACTIVE_DEVICES: 'Active devices',
    SENT_TODAY: 'Sent today',
    DAILY_LIMIT: 'Daily limit',
    UNLIMITED: 'Unlimited',
  },
  METRICS: {
    DEVICES: {
      TITLE: 'Connected Devices',
      SUBTITLE: (total) => `${total} total sessions`,
    },
    TEMPLATES: {
      TITLE: 'Templates',
      SUBTITLE: 'Message templates ready',
    },
    SUCCESS: {
      TITLE: 'Success Rate',
      SUBTITLE: (sent, failed) => `${sent} sent · ${failed} failed`,
    },
    USAGE: {
      TITLE: 'Daily Usage',
      SUBTITLE: (count, limit) => `${count} / ${limit} msgs`,
    },
  },
  STATUS: {
    RUNNING: 'Running',
    COMPLETED: 'Completed',
    FAILED: 'Failed',
    DRAFT: 'Draft',
    PAUSED: 'Paused',
  },
};

// ═══════════════════════════════════════════════════════════
// Icons
// ═══════════════════════════════════════════════════════════

const Icons = {
  Device: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2" width="14" height="20" rx="2"/>
      <line x1="12" y1="18" x2="12.01" y2="18"/>
    </svg>
  ),
  Template: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  Bolt: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  Chart: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  Cart: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1"/>
      <circle cx="20" cy="21" r="1"/>
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
    </svg>
  ),
  Sync: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10"/>
      <polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  Shield: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  Chevron: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
};

// ═══════════════════════════════════════════════════════════
// Configuration
// ═══════════════════════════════════════════════════════════

const QUICK_ACTIONS = [
  {
    id: 'campaign',
    label: 'New Campaign',
    description: 'Bulk send messages',
    icon: Icons.Bolt,
    to: ROUTES.CAMPAIGNS,
    color: 'var(--orange)',
  },
  {
    id: 'template',
    label: 'Add Template',
    description: 'Create message template',
    icon: Icons.Template,
    to: ROUTES.TEMPLATES,
    color: 'var(--blue)',
  },
  {
    id: 'device',
    label: 'Add Device',
    description: 'Connect WhatsApp session',
    icon: Icons.Device,
    to: ROUTES.DEVICES,
    color: 'var(--green)',
  },
  {
    id: 'shopify',
    label: 'Shopify',
    description: 'View abandoned carts',
    icon: Icons.Cart,
    to: ROUTES.INTEGRATIONS_SHOPIFY_MANAGE,
    color: 'var(--purple)',
  },
  {
    id: 'autorun',
    label: 'Auto Run',
    description: 'Cart recovery engine',
    icon: Icons.Sync,
    to: ROUTES.AUTO_RUN,
    color: 'var(--teal)',
  },
  {
    id: 'settings',
    label: 'Safety',
    description: 'Anti-ban & limits',
    icon: Icons.Shield,
    to: ROUTES.SETTINGS,
    color: 'var(--txt2)',
  },
];

const STATUS_COLORS = {
  running: 'var(--orange)',
  completed: 'var(--green)',
  failed: 'var(--red)',
  draft: 'var(--txt3)',
  paused: 'var(--orange)',
};

// ═══════════════════════════════════════════════════════════
// Components
// ═══════════════════════════════════════════════════════════

function ProgressBar({ value, color, height = 3 }) {
  return (
    <div style={{ 
      background: 'var(--bg4)', 
      borderRadius: 99, 
      height, 
      overflow: 'hidden',
    }}>
      <div style={{
        width: `${Math.min(100, value)}%`,
        height: '100%',
        background: color,
        borderRadius: 99,
        transition: 'width 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
      }} />
    </div>
  );
}

function MetricCard({ title, value, subtitle, percentage, color, icon: Icon, onClick, loading }) {
  if (loading) {
    return <SkeletonMetric />;
  }

  return (
    <button
      type="button"
      className="dashpro-metric"
      onClick={onClick}
      style={{ textAlign: 'left', cursor: 'pointer' }}
    >
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        marginBottom: 12,
      }}>
        <span className="dashpro-metric-title">{title}</span>
        <div style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: `${color}18`,
          color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Icon />
        </div>
      </div>
      <div className="dashpro-metric-value" style={{ color }}>
        {value}
      </div>
      <div className="dashpro-metric-sub">{subtitle}</div>
      <ProgressBar value={percentage} color={color} />
    </button>
  );
}

function QuickAction({ label, description, icon: Icon, color, onClick }) {
  return (
    <button
      type="button"
      className="dashpro-shortcut"
      onClick={onClick}
    >
      <span 
        className="dashpro-shortcut-icon"
        style={{ 
          background: `${color}15`,
          color,
        }}
      >
        <Icon />
      </span>
      <span className="dashpro-shortcut-text">
        <span className="dashpro-shortcut-label">{label}</span>
        <span className="dashpro-shortcut-desc">{description}</span>
      </span>
      <Icons.Chevron />
    </button>
  );
}

function CampaignItem({ campaign }) {
  const totalMsgs = campaign.messages?.length || 0;
  const sentCount = campaign.messages?.filter(m => m.status === 'sent').length || 0;
  const percentage = totalMsgs > 0 ? Math.round((sentCount / totalMsgs) * 100) : 0;
  const color = STATUS_COLORS[campaign.status] || STATUS_COLORS.draft;
  const statusText = UI_TEXT.STATUS[campaign.status.toUpperCase()] || campaign.status;

  return (
    <div className="dashpro-campaign-item">
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="dashpro-campaign-name" title={campaign.name}>
          {campaign.name}
        </div>
        <div className="dashpro-campaign-sub">
          {sentCount}/{totalMsgs} sent · {percentage}%
        </div>
      </div>
      <span 
        className="badge"
        style={{
          color,
          background: `${color}15`,
          border: `1px solid ${color}30`,
        }}
      >
        {statusText}
      </span>
    </div>
  );
}

function EmptyCampaigns({ onCreate }) {
  return (
    <div style={{ 
      textAlign: 'center', 
      padding: '48px 24px',
    }}>
      <div style={{ 
        width: 48, 
        height: 48, 
        borderRadius: 12,
        background: 'var(--bg4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 16px',
        color: 'var(--txt3)',
      }}>
        <Icons.Bolt />
      </div>
      <p style={{ 
        fontSize: 14, 
        fontWeight: 600, 
        color: 'var(--txt)',
        marginBottom: 4,
      }}>
        {UI_TEXT.CAMPAIGNS.EMPTY_TITLE}
      </p>
      <p style={{ 
        fontSize: 13, 
        color: 'var(--txt3)',
        marginBottom: 20,
      }}>
        {UI_TEXT.CAMPAIGNS.EMPTY_SUBTITLE}
      </p>
      <button className="btn btn-primary" onClick={onCreate}>
        {UI_TEXT.CAMPAIGNS.CREATE_BUTTON}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Main Dashboard
// ═══════════════════════════════════════════════════════════

export default function Dashboard() {
  const navigate = useNavigate();
  const { campaignUpdates } = useApp();

  const [isLoading, setIsLoading] = useState(true);
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [devices, setDevices] = useState([]);
  const [dailyStats, setDailyStats] = useState({ count: 0 });
  const [settings, setSettings] = useState({ dailyLimit: 50, dailyLimitEnabled: true });
  const [cartStats, setCartStats] = useState({ totalAbandoned: 0, messagesSent: 0, recoveredUsers: 0 });

  async function loadData() {
    setIsLoading(true);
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
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (Object.keys(campaignUpdates || {}).length) {
      loadData();
    }
  }, [campaignUpdates]);

  // Derived stats
  const activeDevices = devices.filter(d => d.status === 'connected').length;
  const sent = campaigns.reduce((a, c) => a + (c.messages?.filter(m => m.status === 'sent').length || 0), 0);
  const failed = campaigns.reduce((a, c) => a + (c.messages?.filter(m => m.status === 'failed').length || 0), 0);
  const total = sent + failed;
  const successRate = total > 0 ? Math.round((sent / total) * 100) : 0;
  const dailyLimit = settings.dailyLimit || 50;
  const dailyPct = settings.dailyLimitEnabled
    ? Math.min(100, Math.round((dailyStats.count / Math.max(1, dailyLimit)) * 100))
    : 0;
  const recoveryRate = cartStats.totalAbandoned > 0
    ? Math.round(((cartStats.recoveredUsers || 0) / cartStats.totalAbandoned) * 100)
    : 0;

  const recentCampaigns = [...campaigns]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  const metrics = [
    {
      id: 'devices',
      title: UI_TEXT.METRICS.DEVICES.TITLE,
      value: activeDevices,
      subtitle: UI_TEXT.METRICS.DEVICES.SUBTITLE(devices.length),
      percentage: devices.length > 0 ? Math.round((activeDevices / devices.length) * 100) : 0,
      color: 'var(--green)',
      icon: Icons.Device,
      to: ROUTES.DEVICES,
    },
    {
      id: 'templates',
      title: UI_TEXT.METRICS.TEMPLATES.TITLE,
      value: templates.length,
      subtitle: UI_TEXT.METRICS.TEMPLATES.SUBTITLE,
      percentage: Math.min(100, templates.length * 5),
      color: 'var(--blue)',
      icon: Icons.Template,
      to: ROUTES.TEMPLATES,
    },
    {
      id: 'success',
      title: UI_TEXT.METRICS.SUCCESS.TITLE,
      value: `${successRate}%`,
      subtitle: UI_TEXT.METRICS.SUCCESS.SUBTITLE(sent, failed),
      percentage: successRate,
      color: successRate >= 80 ? 'var(--green)' : successRate >= 50 ? 'var(--orange)' : 'var(--red)',
      icon: Icons.Bolt,
      to: ROUTES.CAMPAIGNS,
    },
    {
      id: 'usage',
      title: UI_TEXT.METRICS.USAGE.TITLE,
      value: `${dailyPct}%`,
      subtitle: UI_TEXT.METRICS.USAGE.SUBTITLE(
        dailyStats.count.toLocaleString(),
        settings.dailyLimitEnabled ? dailyLimit.toLocaleString() : UI_TEXT.FOOTER.UNLIMITED
      ),
      percentage: dailyPct,
      color: dailyPct >= 90 ? 'var(--red)' : dailyPct >= 70 ? 'var(--orange)' : 'var(--purple)',
      icon: Icons.Chart,
      to: ROUTES.SETTINGS,
    },
  ];

  const cartMetrics = [
    { id: 'abandoned', label: UI_TEXT.CART_RECOVERY.ABANDONED, value: cartStats.totalAbandoned || 0, color: 'var(--orange)' },
    { id: 'sent', label: UI_TEXT.CART_RECOVERY.MESSAGES_SENT, value: cartStats.messagesSent || 0, color: 'var(--blue)' },
    { id: 'recovered', label: UI_TEXT.CART_RECOVERY.RECOVERED, value: cartStats.recoveredUsers || 0, color: 'var(--green)' },
    { id: 'rate', label: UI_TEXT.CART_RECOVERY.RECOVERY_RATE, value: `${recoveryRate}%`, color: recoveryRate >= 20 ? 'var(--green)' : 'var(--txt3)' },
  ];

  return (
    <PageLoader isLoading={isLoading} minDuration={500}>
      <div className="page-content dashpro-page fade-up">
        {/* Hero */}
        <section className="dashpro-hero">
          <div className="dashpro-hero-glow" />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <p className="dashpro-kicker">{UI_TEXT.HERO.KICKER}</p>
            <h1 className="dashpro-title">{UI_TEXT.HERO.TITLE}</h1>
            <p className="dashpro-subtitle">{UI_TEXT.HERO.SUBTITLE}</p>
          </div>
        </section>

        {/* Metrics */}
        <section>
          <p style={{
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--txt3)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            marginBottom: 12,
          }}>
            {UI_TEXT.SECTIONS.METRICS}
          </p>
          <div className="dashpro-metrics-grid">
            {metrics.map((metric) => (
              <MetricCard
                key={metric.id}
                {...metric}
                onClick={() => navigate(metric.to)}
                loading={isLoading}
              />
            ))}
          </div>
        </section>

        {/* Quick Actions */}
        <section>
          <p style={{
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--txt3)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            marginBottom: 12,
          }}>
            {UI_TEXT.SECTIONS.QUICK_ACTIONS}
          </p>
          <div className="dashpro-shortcuts-grid">
            {QUICK_ACTIONS.map((action) => (
              <QuickAction
                key={action.id}
                {...action}
                onClick={() => navigate(action.to)}
              />
            ))}
          </div>
        </section>

        {/* Content Grid */}
        <section className="dashpro-content-grid">
          {/* Cart Recovery */}
          <article className="card dashpro-panel">
            {isLoading ? (
              <SkeletonCard header rows={2} />
            ) : (
              <>
                <div className="dashpro-panel-head">
                  <div>
                    <h2 style={{ margin: 0, fontSize: 15 }}>{UI_TEXT.SECTIONS.CART_RECOVERY}</h2>
                    <p style={{ fontSize: 12, margin: '4px 0 0', color: 'var(--txt3)' }}>
                      Shopify & WooCommerce
                    </p>
                  </div>
                  <button 
                    className="btn btn-ghost btn-sm" 
                    onClick={() => navigate(ROUTES.INTEGRATIONS_SHOPIFY_MANAGE)}
                  >
                    {UI_TEXT.CART_RECOVERY.MANAGE_BUTTON}
                  </button>
                </div>
                <div className="dashpro-cart-grid">
                  {cartMetrics.map((metric) => (
                    <div key={metric.id} className="dashpro-mini-card">
                      <p className="dashpro-mini-label">{metric.label}</p>
                      <h3 style={{ color: metric.color, margin: '6px 0 0' }}>
                        {metric.value}
                      </h3>
                    </div>
                  ))}
                </div>
                {cartStats.totalAbandoned > 0 && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: 'var(--txt3)',
                      marginBottom: 8,
                    }}>
                      <span>{UI_TEXT.CART_RECOVERY.PROGRESS_LABEL}</span>
                      <span style={{ color: 'var(--green)', fontWeight: 600 }}>
                        {recoveryRate}%
                      </span>
                    </div>
                    <ProgressBar value={recoveryRate} color="var(--green)" />
                  </div>
                )}
              </>
            )}
          </article>

          {/* Recent Campaigns */}
          <article className="card dashpro-panel">
            {isLoading ? (
              <SkeletonCard header rows={3} />
            ) : (
              <>
                <div className="dashpro-panel-head">
                  <div>
                    <h2 style={{ margin: 0, fontSize: 15 }}>{UI_TEXT.SECTIONS.CAMPAIGNS}</h2>
                    <p style={{ fontSize: 12, margin: '4px 0 0', color: 'var(--txt3)' }}>
                      {recentCampaigns.length} of {campaigns.length}
                    </p>
                  </div>
                  <button 
                    className="btn btn-ghost btn-sm" 
                    onClick={() => navigate(ROUTES.CAMPAIGNS)}
                  >
                    {UI_TEXT.CAMPAIGNS.VIEW_ALL}
                  </button>
                </div>
                {recentCampaigns.length === 0 ? (
                  <EmptyCampaigns onCreate={() => navigate(ROUTES.CAMPAIGNS)} />
                ) : (
                  <div className="dashpro-campaign-list">
                    {recentCampaigns.map((campaign) => (
                      <CampaignItem key={campaign.id} campaign={campaign} />
                    ))}
                  </div>
                )}
              </>
            )}
          </article>
        </section>

        {/* Status Bar */}
        <section className="card dashpro-footer-strip">
          <div className="dashpro-footer-item">
            <span 
              className="dashpro-footer-dot" 
              style={{ 
                background: 'var(--green)',
                boxShadow: '0 0 6px var(--green)',
              }} 
            />
            <p>
              {UI_TEXT.FOOTER.ACTIVE_DEVICES}: <strong>{activeDevices} / {devices.length}</strong>
            </p>
          </div>
          <div className="dashpro-footer-item">
            <span className="dashpro-footer-dot" style={{ background: 'var(--blue)' }} />
            <p>
              {UI_TEXT.FOOTER.SENT_TODAY}: <strong>{dailyStats.count.toLocaleString()}</strong>
            </p>
          </div>
          <div className="dashpro-footer-item">
            <span className="dashpro-footer-dot" style={{ background: 'var(--orange)' }} />
            <p>
              {UI_TEXT.FOOTER.DAILY_LIMIT}: <strong>
                {settings.dailyLimitEnabled ? dailyLimit.toLocaleString() : UI_TEXT.FOOTER.UNLIMITED}
              </strong>
            </p>
          </div>
        </section>
      </div>
    </PageLoader>
  );
}
