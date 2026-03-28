import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../api.js';
import { useApp } from '../contexts/AppContext.jsx';
import socket from '../socket.js';
import { Skeleton } from '../components/Skeleton.jsx';

// ═══════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════

const UI_TEXT = {
  PAGE: {
    TITLE: 'WhatsApp Devices',
    SUBTITLE: 'Manage your WhatsApp sessions and connections',
  },
  COUNTER: (current, max) => `${current} / ${max}`,
  BUTTONS: {
    ADD_DEVICE: 'Add Device',
    CANCEL: 'Cancel',
    CREATE: 'Create Device',
    CREATING: 'Creating…',
    SHOW_QR: 'Show QR Code',
    DELETE: 'Delete',
    DONE: 'Done',
  },
  EMPTY_STATE: {
    TITLE: 'No devices connected',
    SUBTITLE: 'Add your first WhatsApp device to get started',
  },
  MODAL: {
    ADD_TITLE: 'Add New Device',
    NAME_LABEL: 'Device Name',
    NAME_PLACEHOLDER: 'Enter device name (e.g., My Phone, Work Device)',
    NAME_HINT: 'Choose a descriptive name for this device',
    QR_TITLE: 'Scan to Connect',
    QR_SUBTITLE: 'Open WhatsApp → Settings → Linked Devices → Link a Device',
    QR_WAITING: 'QR code refreshes automatically. Waiting for scan…',
    QR_LOADING: 'Generating QR Code…',
    CONNECTED_TITLE: 'Device Connected!',
    CONNECTED_SUBTITLE: (name) => `${name} is now linked to WhatsApp.`,
  },
  CONFIRM: {
    DELETE_TITLE: 'Delete Device',
    DELETE_MESSAGE: (name) => `Remove "${name}"? This cannot be undone.`,
  },
  TABLE: {
    DEVICE: 'Device',
    STATUS: 'Status',
    CREATED: 'Created',
    ACTIONS: 'Actions',
  },
};

const STATUS_CONFIG = {
  qr_pending: {
    label: 'QR Ready',
    color: 'var(--orange)',
    bg: 'var(--orange-dim)',
  },
  connected: {
    label: 'Connected',
    color: 'var(--green)',
    bg: 'var(--green-dim)',
  },
  disconnected: {
    label: 'Disconnected',
    color: 'var(--red)',
    bg: 'var(--red-dim)',
  },
};

// ═══════════════════════════════════════════════════════════
// Icons
// ═══════════════════════════════════════════════════════════

const Icons = {
  Phone: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2" width="14" height="20" rx="2"/>
      <line x1="12" y1="18" x2="12.01" y2="18"/>
    </svg>
  ),
  Plus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/>
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  Trash: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
      <line x1="10" y1="11" x2="10" y2="17"/>
      <line x1="14" y1="11" x2="14" y2="17"/>
    </svg>
  ),
  QR: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="5" height="5" rx="1"/>
      <rect x="16" y="3" width="5" height="5" rx="1"/>
      <rect x="3" y="16" width="5" height="5" rx="1"/>
      <rect x="16" y="16" width="2" height="2" rx=".5"/>
      <rect x="11" y="3" width="2" height="2" rx=".5"/>
      <rect x="11" y="11" width="2" height="2" rx=".5"/>
      <rect x="3" y="11" width="2" height="2" rx=".5"/>
    </svg>
  ),
  Check: () => (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="9 12 11 14 15 10"/>
    </svg>
  ),
  Spinner: () => (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
    </svg>
  ),
};

// ═══════════════════════════════════════════════════════════
// Skeleton Component
// ═══════════════════════════════════════════════════════════

function DeviceCardSkeleton() {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <Skeleton width={10} height={10} circle />
        <Skeleton width="60%" height={16} />
        <Skeleton width={80} height={22} style={{ marginLeft: 'auto' }} />
      </div>
      <Skeleton width="40%" height={12} style={{ marginBottom: 12 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Skeleton width="100%" height={14} />
        <Skeleton width="100%" height={14} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Utility
// ═══════════════════════════════════════════════════════════

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// ═══════════════════════════════════════════════════════════
// Components
// ═══════════════════════════════════════════════════════════

function DeviceCard({ device, onShowQR, onDelete }) {
  const cfg = STATUS_CONFIG[device.status] || STATUS_CONFIG.disconnected;
  const isConnected = device.status === 'connected';

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '14px 16px',
        borderBottom: '1px solid var(--border)',
      }}>
        <span style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: cfg.color,
          boxShadow: isConnected ? `0 0 6px ${cfg.color}` : 'none',
          flexShrink: 0,
        }} />
        <span style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>
          {device.name}
        </span>
        <span className="badge" style={{
          background: cfg.bg,
          color: cfg.color,
          border: `1px solid ${cfg.color}30`,
        }}>
          {cfg.label}
        </span>
        <button
          onClick={() => onDelete(device)}
          className="btn btn-ghost btn-xs"
          style={{ color: 'var(--txt3)' }}
          title={UI_TEXT.BUTTONS.DELETE}
        >
          <Icons.Trash />
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 16px' }}>
        <div style={{
          fontSize: 11,
          color: 'var(--txt3)',
          fontFamily: 'monospace',
          letterSpacing: '.3px',
          marginBottom: 12,
        }}>
          {device.sessionId}
        </div>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--txt2)',
          marginBottom: 8,
        }}>
          <span>{UI_TEXT.TABLE.STATUS}:</span>
          <span style={{ color: cfg.color }}>{cfg.label}</span>
        </div>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--txt2)',
          marginBottom: isConnected ? 0 : 12,
        }}>
          <span>{UI_TEXT.TABLE.CREATED}:</span>
          <span>{formatDate(device.createdAt)}</span>
        </div>

        {!isConnected && (
          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 4 }}
            onClick={() => onShowQR(device)}
          >
            <Icons.QR />
            {UI_TEXT.BUTTONS.SHOW_QR}
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyState({ onAdd }) {
  return (
    <div style={{ textAlign: 'center', padding: '80px 0' }}>
      <div style={{
        width: 52,
        height: 52,
        borderRadius: 12,
        background: 'var(--bg4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 16px',
        color: 'var(--txt3)',
      }}>
        <Icons.Phone />
      </div>
      <h2 style={{ marginBottom: 6, color: 'var(--txt2)', fontSize: 18 }}>
        {UI_TEXT.EMPTY_STATE.TITLE}
      </h2>
      <p style={{ marginBottom: 20, fontSize: 13, color: 'var(--txt3)' }}>
        {UI_TEXT.EMPTY_STATE.SUBTITLE}
      </p>
      <button className="btn btn-primary" onClick={onAdd}>
        <Icons.Plus />
        {UI_TEXT.BUTTONS.ADD_DEVICE}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════════════════════

export default function Devices() {
  const { showToast, showConfirm, license } = useApp();
  const MAX_DEVICES = license?.deviceLimit ?? 3;

  const [devices, setDevices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [qrModal, setQrModal] = useState(null);
  const pollRef = useRef(null);

  const loadDevices = useCallback(async () => {
    try {
      const list = await api.getDevices();
      setDevices(list);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDevices();
    socket.on('devices_updated', loadDevices);
    socket.on('device_qr', ({ deviceId, qrDataUrl }) => {
      setQrModal(prev => {
        if (!prev || prev.device.id !== deviceId) return prev;
        return { ...prev, qrDataUrl };
      });
    });
    socket.on('device_connected', ({ deviceId }) => {
      setQrModal(prev => {
        if (!prev || prev.device.id !== deviceId) return prev;
        stopPolling();
        return { ...prev, qrDataUrl: null, connected: true };
      });
      loadDevices();
    });

    return () => {
      socket.off('devices_updated', loadDevices);
      socket.off('device_qr');
      socket.off('device_connected');
      stopPolling();
    };
  }, [loadDevices]);

  function startPolling(device) {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const res = await api.getDeviceQR(device.id);
        if (res.status === 'connected') {
          stopPolling();
          setQrModal(prev => prev ? { ...prev, qrDataUrl: null, connected: true } : null);
          loadDevices();
          return;
        }
        if (res.qrDataUrl) {
          setQrModal(prev => prev ? { ...prev, qrDataUrl: res.qrDataUrl } : null);
        }
      } catch (_) {}
    }, 5000);
  }

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  async function handleShowQR(device) {
    try {
      const res = await api.getDeviceQR(device.id);
      setQrModal({
        device,
        qrDataUrl: res.qrDataUrl,
        connected: res.status === 'connected',
      });
      if (res.status !== 'connected') startPolling(device);
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  function handleCloseQR() {
    stopPolling();
    setQrModal(null);
  }

  async function handleAdd(e) {
    e.preventDefault();
    const name = deviceName.trim();
    if (!name) return;

    setIsAdding(true);
    try {
      const device = await api.createDevice(name);
      setDevices(prev => [...prev, device]);
      setIsAddOpen(false);
      setDeviceName('');
      showToast(`Device "${device.name}" created`, 'success');
      await handleShowQR(device);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setIsAdding(false);
    }
  }

  async function handleDelete(device) {
    const ok = await showConfirm(
      UI_TEXT.CONFIRM.DELETE_TITLE,
      UI_TEXT.CONFIRM.DELETE_MESSAGE(device.name),
      { danger: true, confirmLabel: UI_TEXT.BUTTONS.DELETE }
    );
    if (!ok) return;

    try {
      await api.deleteDevice(device.id);
      setDevices(prev => prev.filter(d => d.id !== device.id));
      showToast('Device removed', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  const canAddDevice = devices.length < MAX_DEVICES;

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 46,
            height: 46,
            borderRadius: 12,
            background: 'var(--green-dim)',
            color: 'var(--green)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Icons.Phone />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1>{UI_TEXT.PAGE.TITLE}</h1>
              <span className="badge badge-blue">
                {UI_TEXT.COUNTER(devices.length, MAX_DEVICES)}
              </span>
            </div>
            <p className="page-sub">{UI_TEXT.PAGE.SUBTITLE}</p>
          </div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setDeviceName('');
            setIsAddOpen(true);
          }}
          disabled={!canAddDevice}
        >
          <Icons.Plus />
          {UI_TEXT.BUTTONS.ADD_DEVICE}
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: 16,
        }}>
          {[1, 2, 3].map(i => <DeviceCardSkeleton key={i} />)}
        </div>
      ) : devices.length === 0 ? (
        <EmptyState onAdd={() => {
          setDeviceName('');
          setIsAddOpen(true);
        }} />
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: 16,
        }}>
          {devices.map(device => (
            <DeviceCard
              key={device.id}
              device={device}
              onShowQR={handleShowQR}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Add Device Modal */}
      {isAddOpen && createPortal(
        <div className="modal-overlay" onClick={() => setIsAddOpen(false)}>
          <div className="modal modal-md" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{UI_TEXT.MODAL.ADD_TITLE}</h3>
              <button className="modal-close" onClick={() => setIsAddOpen(false)}>×</button>
            </div>
            <form onSubmit={handleAdd} className="modal-body">
              <div className="form-group">
                <label>{UI_TEXT.MODAL.NAME_LABEL}</label>
                <input
                  type="text"
                  placeholder={UI_TEXT.MODAL.NAME_PLACEHOLDER}
                  value={deviceName}
                  onChange={e => setDeviceName(e.target.value)}
                  autoFocus
                  maxLength={60}
                />
                <p style={{ fontSize: 11, marginTop: 6, color: 'var(--txt3)' }}>
                  {UI_TEXT.MODAL.NAME_HINT}
                </p>
              </div>
            </form>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setIsAddOpen(false)}
              >
                {UI_TEXT.BUTTONS.CANCEL}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isAdding || !deviceName.trim()}
                onClick={handleAdd}
              >
                {isAdding ? UI_TEXT.BUTTONS.CREATING : (
                  <>
                    <Icons.QR />
                    {UI_TEXT.BUTTONS.CREATE}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* QR Code Modal */}
      {qrModal && createPortal(
        <div className="modal-overlay" onClick={handleCloseQR}>
          <div className="modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header" style={{ textAlign: 'center', flexDirection: 'column', gap: 4 }}>
              <h3>{UI_TEXT.MODAL.QR_TITLE}</h3>
              <p style={{ fontSize: 12, color: 'var(--txt3)' }}>{UI_TEXT.MODAL.QR_SUBTITLE}</p>
            </div>
            <div className="modal-body" style={{ textAlign: 'center' }}>
              {qrModal.connected ? (
                <div style={{ padding: '20px 0' }}>
                  <div style={{ color: 'var(--green)', marginBottom: 16 }}>
                    <Icons.Check />
                  </div>
                  <h3 style={{ color: 'var(--green)', marginBottom: 8 }}>
                    {UI_TEXT.MODAL.CONNECTED_TITLE}
                  </h3>
                  <p style={{ fontSize: 13, color: 'var(--txt2)' }}>
                    {UI_TEXT.MODAL.CONNECTED_SUBTITLE(qrModal.device.name)}
                  </p>
                  <button
                    className="btn btn-primary"
                    style={{ marginTop: 20 }}
                    onClick={handleCloseQR}
                  >
                    {UI_TEXT.BUTTONS.DONE}
                  </button>
                </div>
              ) : qrModal.qrDataUrl ? (
                <>
                  <div style={{
                    background: '#fff',
                    borderRadius: 12,
                    padding: 12,
                    display: 'inline-block',
                    marginBottom: 16,
                  }}>
                    <img
                      src={qrModal.qrDataUrl}
                      alt="QR Code"
                      style={{ width: 260, height: 260, display: 'block' }}
                    />
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--txt3)' }}>
                    {UI_TEXT.MODAL.QR_WAITING}
                  </p>
                  <button
                    className="btn btn-ghost"
                    style={{ marginTop: 16 }}
                    onClick={handleCloseQR}
                  >
                    {UI_TEXT.BUTTONS.CANCEL}
                  </button>
                </>
              ) : (
                <div style={{ padding: '40px 0' }}>
                  <div style={{ color: 'var(--txt3)', marginBottom: 16 }}>
                    <Icons.Spinner />
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--txt2)' }}>
                    {UI_TEXT.MODAL.QR_LOADING}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
