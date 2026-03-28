import { NavLink, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext.jsx';

const FEATURE_KEY = {
    '/live-chat': 'liveChat',
};

const LockIcon = () => (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0, opacity: .65 }}>
        <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    </svg>
);

const ChevronIcon = ({ expanded }) => (
    <svg 
        width="12" 
        height="12" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        style={{ 
            flexShrink: 0, 
            opacity: 0.5,
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
        }}
    >
        <polyline points="6 9 12 15 18 9"/>
    </svg>
);

// Main navigation items
const MAIN_NAV = [
    {
        to: '/dashboard',
        label: 'Dashboard',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
            </svg>
        ),
    },
    {
        to: '/devices',
        label: 'Devices',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>
            </svg>
        ),
    },
    {
        to: '/templates',
        label: 'Templates',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
        ),
    },
    {
        to: '/campaigns',
        label: 'Campaigns',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
        ),
    },
    {
        to: '/live-chat',
        label: 'Live Chat',
        icon: (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
        ),
    },
];

const AUTO_RUN_NAV = {
    to: '/auto-run',
    label: 'Auto Run',
    icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
        </svg>
    ),
};

const SETTINGS_NAV = {
    to: '/settings',
    label: 'Safety Settings',
    icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
    ),
};

export default function Sidebar({ open, onClose }) {
    const location = useLocation();
    const { license } = useApp();
    const features = license?.features || {};
    
    // State for integrations dropdown
    const [integrationsExpanded, setIntegrationsExpanded] = useState(false);
    
    // Check if we're on an integration page
    const isOnIntegrationPage = location.pathname.startsWith('/integrations');
    const isOnConnectPage = location.pathname === '/integrations' || location.pathname === '/integrations/';
    const isOnManagePage = location.pathname.includes('/manage') && !isOnConnectPage;
    
    // Auto-expand integrations if on integration page
    useEffect(() => {
        if (isOnIntegrationPage) {
            setIntegrationsExpanded(true);
        }
    }, [isOnIntegrationPage]);

    function isLocked(to) {
        const key = FEATURE_KEY[to];
        return key && features[key] === false;
    }

    function isActive(to) {
        return location.pathname === to || location.pathname === to + '/';
    }

    useEffect(() => {
        if (onClose) onClose();
    }, [location.pathname]);

    const planName = license?.plan
        ? license.plan.charAt(0).toUpperCase() + license.plan.slice(1)
        : 'QwikSend';
    const validity = license?.isLifetime ? 'Lifetime'
        : license?.daysLeft != null ? `${license.daysLeft}d remaining`
        : 'Active';

    return (
        <>
            {open && <div className="sidebar-overlay" onClick={onClose} />}
            <aside className={`sidebar${open ? ' sidebar--open' : ''}`}>

                {/* Logo area */}
                <div className="sidebar-logo">
                    <img
                        src="/logo.svg"
                        alt="QwikSend"
                        style={{ height: 48, width: 'auto', maxWidth: 180 }}
                    />
                </div>

                {/* Navigation sections */}
                <nav className="sidebar-nav">
                    
                    {/* Main Section */}
                    <div>
                        <div className="sidebar-section-label">Main</div>
                        {MAIN_NAV.map(({ to, label, icon }) => {
                            const locked = isLocked(to);
                            const active = isActive(to);
                            return (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={`nav-item${active ? ' active' : ''}${locked ? ' nav-item--locked' : ''}`}
                                >
                                    <span className="nav-icon">{icon}</span>
                                    <span style={{
                                        flex: 1,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 5,
                                        opacity: locked ? .5 : 1,
                                    }}>
                                        {label}
                                        {locked && <LockIcon />}
                                    </span>
                                </NavLink>
                            );
                        })}
                    </div>

                    {/* Automation Section */}
                    <div>
                        <div className="sidebar-section-label">Automation</div>
                        
                        {/* Integrations with Dropdown */}
                        <div>
                            <button
                                onClick={() => setIntegrationsExpanded(!integrationsExpanded)}
                                className={`nav-item${isOnIntegrationPage ? ' active' : ''}`}
                                style={{ 
                                    width: '100%',
                                    background: 'none',
                                    border: 'none',
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                }}
                            >
                                <span className="nav-icon">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>
                                        <path d="M6 9v6M13.5 6.5 9 9.5M13.5 17.5 9 14.5"/>
                                    </svg>
                                </span>
                                <span style={{
                                    flex: 1,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 5,
                                }}>
                                    Integrations
                                </span>
                                <ChevronIcon expanded={integrationsExpanded} />
                            </button>

                            {/* Integrations Dropdown */}
                            {integrationsExpanded && (
                                <div style={{ 
                                    marginLeft: 8,
                                    marginTop: 2,
                                    marginBottom: 2,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 1,
                                }}>
                                    {/* Connect */}
                                    <NavLink
                                        to="/integrations"
                                        className={`nav-item${isOnConnectPage ? ' active' : ''}`}
                                        style={{ 
                                            paddingLeft: 44,
                                            fontSize: 12.5,
                                        }}
                                    >
                                        <span style={{ opacity: 0.8 }}>Connect</span>
                                    </NavLink>
                                    
                                    {/* Manage */}
                                    <NavLink
                                        to="/integrations/shopify/manage"
                                        className={`nav-item${isOnManagePage ? ' active' : ''}`}
                                        style={{ 
                                            paddingLeft: 44,
                                            fontSize: 12.5,
                                        }}
                                    >
                                        <span style={{ opacity: 0.8 }}>Manage</span>
                                    </NavLink>
                                </div>
                            )}
                        </div>

                        {/* Auto Run */}
                        <NavLink
                            to={AUTO_RUN_NAV.to}
                            className={`nav-item${isActive(AUTO_RUN_NAV.to) ? ' active' : ''}`}
                        >
                            <span className="nav-icon">{AUTO_RUN_NAV.icon}</span>
                            <span style={{ flex: 1 }}>{AUTO_RUN_NAV.label}</span>
                        </NavLink>
                    </div>

                    {/* System Section */}
                    <div>
                        <div className="sidebar-section-label">System</div>
                        <NavLink
                            to={SETTINGS_NAV.to}
                            className={`nav-item${isActive(SETTINGS_NAV.to) ? ' active' : ''}`}
                        >
                            <span className="nav-icon">{SETTINGS_NAV.icon}</span>
                            <span style={{ flex: 1 }}>{SETTINGS_NAV.label}</span>
                        </NavLink>
                    </div>
                </nav>

                {/* Footer */}
                <div className="sidebar-footer">
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: 'var(--bg3)',
                        border: '1px solid var(--border)',
                    }}>
                        <div style={{
                            width: 28, height: 28, borderRadius: '50%',
                            background: 'linear-gradient(135deg, #7c3aed 0%, #4a9eff 100%)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0,
                        }}>
                            Z
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                                fontSize: 12.5, fontWeight: 600, color: 'var(--txt)',
                                lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                                {planName}
                            </div>
                            <div style={{ fontSize: 10.5, color: 'var(--txt3)', lineHeight: 1.2 }}>
                                {validity}
                            </div>
                        </div>
                        <div style={{
                            width: 7, height: 7, borderRadius: '50%',
                            background: license?.valid ? 'var(--green)' : 'var(--red)',
                            boxShadow: license?.valid ? '0 0 5px var(--green)' : 'none',
                            flexShrink: 0,
                            animation: license?.valid ? 'glow 2s ease-in-out infinite' : 'none',
                        }} />
                    </div>
                </div>
            </aside>
        </>
    );
}
