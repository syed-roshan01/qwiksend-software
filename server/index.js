'use strict';
const express  = require('express');
const http     = require('http');
const { Server } = require('socket.io');
const path     = require('path');
const QRCode   = require('qrcode');

const isDev = !process.versions.electron;
const VITE_PORT = 5173;

const storage       = require('../src/storage');
const deviceManager = require('../src/deviceManager');
const socketSingleton = require('./socket');
const requireLicense  = require('./middleware/requireLicense');
const integrationsRoutes = require('./routes/integrations');

// ── App & server ──────────────────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: '*' } });
socketSingleton.init(io);

function captureRawBody(req, _res, buf) {
    if (buf && buf.length) req.rawBody = Buffer.from(buf);
}

app.use(express.json({ limit: '50mb', verify: captureRawBody }));
app.use(express.urlencoded({ extended: true, limit: '50mb', verify: captureRawBody }));
// In dev mode Vite serves everything; only mount static in production
if (!isDev) {
    app.use(express.static(path.join(__dirname, '..', 'public')));
}

// ── Unprotected routes ────────────────────────────────────────────────────────
app.use('/api/license', require('./routes/license'));

// ── License guard for all other /api/* routes ─────────────────────────────────
app.use('/api', requireLicense);

// ── Protected routes ──────────────────────────────────────────────────────────
app.use('/api',              require('./routes/settings'));
app.use('/api/templates',    require('./routes/templates'));
app.use('/api/campaigns',    require('./routes/campaigns'));
app.use('/api/campaigns',    require('./services/campaignService'));   // send / pause
app.use('/api/devices',      require('./routes/devices'));
app.use('/api/backup',       require('./routes/backup'));
app.use('/api/live-chat',     require('./routes/liveChat'));
app.use('/api/integrations',  integrationsRoutes);
app.use('/api/cart-recovery', require('./routes/cartRecovery'));
app.use('/api/auto-run',      require('./routes/autoRun'));
app.use('/api/mobile',        require('./routes/mobile'));

// ── SPA fallback / dev proxy ─────────────────────────────────────────────────
if (isDev) {
    // Transparent proxy to Vite dev server — makes tunnel + local URL work
    // on mobile without needing a production build.
    app.use((req, res) => {
        const proxyReq = http.request(
            {
                hostname: '127.0.0.1',
                port: VITE_PORT,
                path: req.url,
                method: req.method,
                headers: { ...req.headers, host: `localhost:${VITE_PORT}` },
            },
            (proxyRes) => {
                res.writeHead(proxyRes.statusCode, proxyRes.headers);
                proxyRes.pipe(res, { end: true });
            }
        );
        proxyReq.on('error', () =>
            res.status(502).send('Vite dev server unreachable — run: npm run dev:react')
        );
        req.pipe(proxyReq, { end: true });
    });
} else {
    app.get('/{*path}', (_req, res) => {
        res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
    });
}

// ── Device socket events ──────────────────────────────────────────────────────
deviceManager.on('device_qr', async (deviceId) => {
    try {
        const inst = deviceManager.get(deviceId);
        const qr   = inst?.getQR();
        if (!qr) return;
        const qrDataUrl = await QRCode.toDataURL(qr, { width: 300, margin: 2 });
        io.emit('device_qr', { deviceId, qrDataUrl });
    } catch (_) {}
});

deviceManager.on('device_ready', async (deviceId) => {
    try {
        const devices = await storage.getDevices();
        const device  = devices.find(d => d.id === deviceId);
        const label   = device?.name || deviceId;
        if (device) { device.status = 'connected'; await storage.saveDevices(devices); }
        console.log(`[DeviceManager] WhatsApp reconnected: ${label}`);
        io.emit('device_connected', { deviceId });
        io.emit('devices_updated');
        // Force Shopify webhook re-sync on every WhatsApp reconnect
        require('./routes/integrations').triggerWebhookSync()
            .then(() => console.log(`[Integrations] Shopify webhooks re-synced after ${label} reconnected`))
            .catch((e) => console.warn('[Integrations] Webhook re-sync failed:', e.message));
    } catch (_) {}
});

deviceManager.on('device_disconnected', async (deviceId) => {
    try {
        const devices = await storage.getDevices();
        const device  = devices.find(d => d.id === deviceId);
        if (device && device.status === 'connected') {
            device.status = 'disconnected';
            await storage.saveDevices(devices);
        }
        io.emit('devices_updated');
    } catch (_) {}
});

// ── Register incoming-message engines (order matters — breaks are internal) ───
require('./services/liveChatEngine');
require('./services/cartRecoveryEngine');
require('./services/autoRunEngine');

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`\n  QwikSend WhatsApp Sender`);
    console.log(`  Open: http://localhost:${PORT}\n`);
    deviceManager.initSavedDevices().catch(err => console.error('[DeviceManager] Init error:', err));

    setTimeout(() => {
        if (typeof integrationsRoutes.bootstrapAutoIntegrations === 'function') {
            integrationsRoutes.bootstrapAutoIntegrations().catch(() => {});
        }
    }, 1200);
});
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.warn(`[QwikSend] Port ${PORT} already in use — another instance may be running.`);
        // App window will connect to the already-running server on the same port
    } else {
        throw err;
    }
});

module.exports = { app, server, io };
