'use strict';
const express = require('express');
const router = express.Router();
const storage = require('../../src/storage');
const autoRunEngine = require('../services/autoRunEngine');

// GET /api/auto-run/config
router.get('/config', async (req, res) => {
    try {
        const cfg = await storage.getAutoRunConfig();
        res.json(cfg);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/auto-run/config
router.put('/config', async (req, res) => {
    try {
        const cfg = req.body || {};
        await storage.saveAutoRunConfig(cfg);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/auto-run/status
router.get('/status', (req, res) => {
    res.json(autoRunEngine.getState());
});

module.exports = router;
