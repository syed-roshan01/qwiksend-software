'use strict';
const path = require('path');
const fs = require('fs');

const storage = require('../../src/storage');
const deviceManager = require('../../src/deviceManager');
const { IMAGES_DIR } = require('../constants');
const { personalizeText } = require('../utils/text');
const { getTodayCount, incrementDailyCount } = require('../utils/dailyStats');

const POLL_MS = 30_000;
let processing = false;
let rrIndex = 0;

const engineState = {
    running: false,
    lastRunAt: null,
    lastSentAt: null,
    totalSent: 0,
    pendingCount: 0,
    error: null,
};

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

function fmtCartItems(items) {
    if (!Array.isArray(items) || !items.length) return 'Items in cart';
    return items
        .map((item) => {
            const title = String(item.title || item.name || 'Item').trim();
            const qty = Number(item.quantity || 1) || 1;
            return `${title} x${qty}`;
        })
        .join(', ');
}

function withCartVariables(template, entry) {
    const replacements = {
        '{{checkout_link}}': entry.checkoutLink || '',
        '{{cart_items}}': fmtCartItems(entry.cartItems),
        '{{name}}': entry.customerName || '',
    };
    let out = String(template || '');
    Object.entries(replacements).forEach(([token, val]) => {
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(escaped, 'gi'), String(val));
    });
    return personalizeText(out, entry.customerName, entry.phone);
}

async function getReadyDevices() {
    const devices = await storage.getDevices();
    const ready = [];
    for (const d of devices) {
        const inst = deviceManager.get(d.id);
        if (inst && inst.isReady()) ready.push(inst);
    }
    if (!ready.length) {
        const fallback = deviceManager.getFirstReady();
        if (fallback) ready.push(fallback);
    }
    return ready;
}

async function pickDevice(cfg, allReady) {
    if (cfg.deviceMode === 'selected' && cfg.selectedDeviceId) {
        const d = deviceManager.get(cfg.selectedDeviceId);
        if (d && d.isReady()) return d;
    }
    if (!allReady.length) return null;
    const device = allReady[rrIndex % allReady.length];
    rrIndex++;
    return device;
}

async function sendAutoRunMessage(device, entry, template) {
    const jid = device.getRecipientNumber(entry.phone);
    const caption = withCartVariables(template.content || '', entry);

    // Carousel
    if (
        template.templateType === 'carousel' &&
        Array.isArray(template.cards) &&
        template.cards.length >= 2
    ) {
        const cards = template.cards.map((card) => ({
            text: withCartVariables(card.text || '', entry),
            footer: card.footer || '',
            buttons: Array.isArray(card.buttons) ? card.buttons.filter(Boolean) : [],
            imagePath: card.imageFile
                ? (() => {
                    const p = path.join(IMAGES_DIR, card.imageFile);
                    return fs.existsSync(p) ? p : null;
                })()
                : null,
        }));
        await device.sendCarousel(jid, caption, cards, {
            title: template.carouselTitle || '',
            subtitle: template.carouselSubtitle || '',
            footer: template.carouselFooter || '',
        });
        return;
    }

    // Poll
    if (
        template.templateType === 'poll' &&
        template.pollQuestion &&
        Array.isArray(template.pollOptions) &&
        template.pollOptions.length >= 2
    ) {
        const pollMediaPath = template.mediaFile
            ? (() => {
                const p = path.join(IMAGES_DIR, template.mediaFile);
                return fs.existsSync(p) ? p : null;
            })()
            : null;
        await device.sendPoll(
            jid,
            caption,
            withCartVariables(template.pollQuestion, entry),
            template.pollOptions,
            pollMediaPath
        );
        return;
    }

    // Contact card
    if (template.templateType === 'contact' && template.contactName) {
        await device.sendContact(
            jid,
            withCartVariables(template.contactName, entry),
            template.contactPhone || '',
            caption
        );
        return;
    }

    // Location
    if (template.templateType === 'location' && template.locationName) {
        await device.sendLocation(
            jid,
            template.locationName,
            template.locationAddress || '',
            template.locationLat || '0',
            template.locationLng || '0',
            caption
        );
        return;
    }

    // Standard (text, image, document, buttons, list)
    const mediaPath = template.imageFile
        ? path.join(IMAGES_DIR, template.imageFile)
        : template.mediaFile
        ? (() => {
            const p = path.join(IMAGES_DIR, template.mediaFile);
            return fs.existsSync(p) ? p : null;
        })()
        : null;

    const mediaType = template.imageFile
        ? 'image'
        : template.mediaFile
        ? template.mediaType || template.templateType || 'document'
        : null;

    // Process button URLs to replace variables like {{checkout_link}}
    const processedButtons = Array.isArray(template.buttons) 
        ? template.buttons.filter(Boolean).map(btn => {
            if (typeof btn === 'object' && btn.url) {
                return { ...btn, url: withCartVariables(btn.url, entry) };
            }
            return btn;
        })
        : [];

    await device.sendMessage(
        jid,
        caption,
        mediaPath,
        template.buttonType || 'none',
        processedButtons,
        template.listButtonText || 'View Options',
        Array.isArray(template.listSections) ? template.listSections : [],
        mediaType
    );
}

async function processAutoRun() {
    if (processing) return;
    processing = true;
    engineState.lastRunAt = new Date().toISOString();

    try {
        const [cfg, settings, entries, allTemplates] = await Promise.all([
            storage.getAutoRunConfig(),
            storage.getSettings(),
            storage.getCartRecoveryEntries(),
            storage.getTemplates(),
        ]);

        engineState.running = cfg.enabled;

        // Enrich missing names from Shopify checkout API for any pending entries
        const toEnrich = entries.filter((e) => e.enrichPending && e.source === 'shopify' && !e.customerName && e.phone);
        if (toEnrich.length) {
            try {
                const intCfg = await storage.getIntegrationsConfig();
                const shopify = intCfg?.shopify;
                if (shopify?.storeUrl && shopify?.accessToken) {
                    const apiUrl = shopify.storeUrl.replace(/\/$/, '') + '/admin/api/2026-01/checkouts.json?limit=250';
                    const resp = await fetch(apiUrl, { headers: { 'X-Shopify-Access-Token': shopify.accessToken } });
                    const checkouts = (await resp.json().catch(() => ({}))).checkouts || [];
                    let enriched = false;
                    for (const e of toEnrich) {
                        const ep = String(e.phone || '').replace(/\D/g, '');
                        const co = checkouts.find((c) => {
                            if (!c.phone) return false;
                            const cp = String(c.phone).replace(/\D/g, '');
                            return cp.length >= 10 && ep.length >= 10 && (cp.endsWith(ep.slice(-10)) || ep.endsWith(cp.slice(-10)));
                        });
                        if (co) {
                            const sa = Array.isArray(co.shipping_address) ? null : co.shipping_address;
                            const ba = Array.isArray(co.billing_address)  ? null : co.billing_address;
                            const cu = co.customer || {};
                            const fn = sa?.first_name || ba?.first_name || cu.first_name || '';
                            const ln = sa?.last_name  || ba?.last_name  || cu.last_name  || '';
                            const found = [fn, ln].filter(Boolean).join(' ').trim() || sa?.name || ba?.name || cu.name || '';
                            if (found) {
                                e.customerName = found;
                                e.enrichPending = false;
                                enriched = true;
                                console.log(`[AutoRun] Enriched name "${found}" for entry ${e.id.slice(0, 8)}`);
                            }
                        }
                    }
                    if (enriched) await storage.saveCartRecoveryEntries(entries);
                }
            } catch (_) {}
        }

        if (!cfg.enabled) {
            engineState.pendingCount = 0;
            return;
        }

        const enabledTplIds = (cfg.templates || [])
            .filter((t) => t.enabled)
            .map((t) => t.templateId);

        const templatePool = allTemplates.filter((t) => enabledTplIds.includes(t.id));

        const delayMs = Math.max(0, Number(cfg.abandonedDelayMinutes ?? 10)) * 60 * 1000;
        const now = Date.now();

        const pending = entries.filter((e) => {
            if (e.status !== 'abandoned') return false;
            if (e.autoRunSentAt) return false;
            if (e.notOnWhatsApp) return false;
            if (String(e.phone || '').replace(/\D/g, '').length < 10) return false;
            if (delayMs > 0) {
                const ts = e.lastEventAt || e.createdAt;
                if (ts && (now - new Date(ts).getTime()) < delayMs) return false;
            }
            return true;
        });

        engineState.pendingCount = pending.length;

        if (!templatePool.length || !pending.length) return;

        const allReady = await getReadyDevices();
        if (!allReady.length) {
            engineState.error = 'No connected WhatsApp device available';
            return;
        }

        const intervalMs = Math.max(5_000, Number(cfg.messageIntervalSeconds || 30) * 1000);
        const batchSize = Math.max(1, Number(cfg.batchSize || 10));
        const batchRestMs = Math.max(30_000, Number(cfg.batchRestSeconds || 120) * 1000);
        let batchCount = 0;

        for (const entry of pending) {
            // Daily limit
            if (
                settings.dailyLimitEnabled !== false &&
                getTodayCount() >= Number(settings.dailyLimit || 50)
            ) {
                engineState.error = `Daily limit (${settings.dailyLimit}) reached`;
                break;
            }

            const device = await pickDevice(cfg, allReady);
            if (!device) {
                engineState.error = 'No connected device available';
                break;
            }

            const template = templatePool[Math.floor(Math.random() * templatePool.length)];

            // If name is missing, try to fetch it from Shopify API right before sending
            if (!entry.customerName && entry.source === 'shopify' && entry.phone) {
                try {
                    const intCfg = await storage.getIntegrationsConfig();
                    const shopify = intCfg?.shopify;
                    if (shopify?.storeUrl && shopify?.accessToken) {
                        const apiUrl = shopify.storeUrl.replace(/\/$/, '') + `/admin/api/2026-01/checkouts.json?limit=250`;
                        const resp = await fetch(apiUrl, { headers: { 'X-Shopify-Access-Token': shopify.accessToken } });
                        const data = await resp.json().catch(() => ({}));
                        const ep = String(entry.phone || '').replace(/\D/g, '');
                        const co = (data?.checkouts || []).find((c) => {
                            if (!c.phone) return false;
                            const cp = String(c.phone).replace(/\D/g, '');
                            return cp.length >= 10 && ep.length >= 10 && (cp.endsWith(ep.slice(-10)) || ep.endsWith(cp.slice(-10)));
                        });
                        if (co) {
                            const sa = Array.isArray(co.shipping_address) ? null : co.shipping_address;
                            const ba = Array.isArray(co.billing_address)  ? null : co.billing_address;
                            const cu = co.customer || {};
                            const fn = sa?.first_name || ba?.first_name || cu.first_name || '';
                            const ln = sa?.last_name  || ba?.last_name  || cu.last_name  || '';
                            const found = [fn, ln].filter(Boolean).join(' ').trim() || sa?.name || ba?.name || cu.name || '';
                            if (found) { entry.customerName = found; entry.enrichPending = false; }
                        }
                    }
                } catch (_) {}
            }

            // Typing simulation
            if (cfg.typingEnabled !== false) {
                const typMin = Math.max(1, Number(cfg.typingMin || 3));
                const typMax = Math.max(typMin, Number(cfg.typingMax || 8));
                const typingMs = Math.round(
                    (typMin + Math.random() * (typMax - typMin)) * 1000
                );
                try {
                    const jid = device.getRecipientNumber(entry.phone);
                    await device.sendTyping(jid, typingMs);
                } catch (_) {}
            }

            try {
                await sendAutoRunMessage(device, entry, template);
                entry.autoRunSentAt = new Date().toISOString();
                entry.sentAt = entry.autoRunSentAt;
                entry.autoRunTemplateId = template.id;
                entry.autoRunTemplateName = template.name || '';
                entry.autoRunError = null;
                entry.notOnWhatsApp = false;
                incrementDailyCount();
                engineState.totalSent++;
                engineState.lastSentAt = new Date().toISOString();
                engineState.pendingCount = Math.max(0, engineState.pendingCount - 1);
                engineState.error = null;
                batchCount++;
                console.log(
                    `[AutoRun] Sent to ${entry.customerName || entry.phone} via "${template.name || template.id}"`
                );
            } catch (err) {
                entry.autoRunError = err.message;
                if (/not registered on whatsapp/i.test(err.message || '')) {
                    entry.notOnWhatsApp = true;
                    console.log(`[AutoRun] ${entry.phone} is not on WhatsApp — flagged, will not retry`);
                }
                console.error(`[AutoRun] Failed ${entry.phone}:`, err.message);
            }

            // Always persist after each attempt
            await storage.saveCartRecoveryEntries(entries);

            // Delay strategy
            if (batchCount > 0 && batchCount % batchSize === 0) {
                await sleep(batchRestMs);
            } else {
                await sleep(intervalMs);
            }
        }
    } catch (err) {
        engineState.error = err.message;
        console.error('[AutoRun] Engine error:', err.message);
    } finally {
        processing = false;
    }
}

// Start polling loop
setInterval(() => processAutoRun().catch(() => {}), POLL_MS);
// Run once immediately after server is ready
setTimeout(() => processAutoRun().catch(() => {}), 5_000);

function getState() {
    return { ...engineState };
}

module.exports = { getState };
