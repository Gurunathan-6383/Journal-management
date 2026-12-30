const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { safeJson } = require('../utils/helpers');
const { getDefaultSettings } = require('../utils/initDb');

const router = express.Router();

async function readSettings() {
  const pool = getPool();
  const [rows] = await pool.query('SELECT settings_json FROM website_settings WHERE id = 1');
  if (rows.length === 0) return getDefaultSettings();
  return { ...getDefaultSettings(), ...safeJson(rows[0].settings_json, {}) };
}

// Public
router.get('/', async (req, res) => {
  try {
    const settings = await readSettings();
    res.json(settings);
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ message: 'Failed to load settings' });
  }
});

// Admin update
router.put('/', authRequired, async (req, res) => {
  try {
    const incoming = req.body || {};
    const current = await readSettings();
    const merged = deepMerge(current, incoming);
    const pool = getPool();
    await pool.query(
      'INSERT INTO website_settings (id, settings_json) VALUES (1, ?) ON DUPLICATE KEY UPDATE settings_json = VALUES(settings_json)',
      [JSON.stringify(merged)]
    );
    await pool.query('INSERT INTO activity_logs (admin_id, action, entity_type, details) VALUES (?, ?, ?, ?)', [
      req.admin.id, 'Updated website settings', 'settings', 'Website settings updated',
    ]);
    res.json({ message: 'Settings saved', settings: merged });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ message: 'Failed to save settings' });
  }
});

function deepMerge(target, source) {
  if (Array.isArray(source)) return source;
  if (typeof source !== 'object' || source === null) return source;
  const out = { ...(target || {}) };
  for (const key of Object.keys(source)) {
    const sv = source[key];
    const tv = (target || {})[key];
    if (Array.isArray(sv)) out[key] = sv;
    else if (sv && typeof sv === 'object' && !Array.isArray(sv)) out[key] = deepMerge(tv && typeof tv === 'object' ? tv : {}, sv);
    else out[key] = sv;
  }
  return out;
}

module.exports = router;
