const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { toBool, toInt } = require('../utils/helpers');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const conditions = [];
    const params = [];
    if (req.query.all !== '1') conditions.push('is_active = 1');
    if (req.query.journal_id) { conditions.push('(journal_id = ? OR journal_id IS NULL)'); params.push(toInt(req.query.journal_id)); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT a.*, j.short_name AS journal_short_name FROM journal_announcements a
       LEFT JOIN journals j ON j.id = a.journal_id ${where} ORDER BY a.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get announcements error:', err);
    res.status(500).json({ message: 'Failed to load announcements' });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.title) return res.status(400).json({ message: 'Announcement title is required' });
    const [r] = await getPool().query(
      `INSERT INTO journal_announcements (journal_id, title, content, is_active, published_at)
       VALUES (?,?,?,?,?)`,
      [b.journal_id ? toInt(b.journal_id) : null, b.title, b.content || '',
        toBool(b.is_active, true) ? 1 : 0, b.published_at || null]
    );
    const [rows] = await getPool().query('SELECT * FROM journal_announcements WHERE id = ?', [r.insertId]);
    res.status(201).json({ message: 'Announcement created', announcement: rows[0] });
  } catch (err) {
    console.error('Create announcement error:', err);
    res.status(500).json({ message: 'Failed to create announcement' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM journal_announcements WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Announcement not found' });
    const e = ex[0];
    await pool.query(
      `UPDATE journal_announcements SET journal_id=?, title=?, content=?, is_active=?, published_at=? WHERE id=?`,
      [b.journal_id !== undefined ? (b.journal_id ? toInt(b.journal_id) : null) : e.journal_id,
        b.title ?? e.title, b.content ?? e.content,
        b.is_active !== undefined ? (toBool(b.is_active) ? 1 : 0) : e.is_active,
        b.published_at !== undefined ? (b.published_at || null) : e.published_at, id]
    );
    const [rows] = await pool.query('SELECT * FROM journal_announcements WHERE id = ?', [id]);
    res.json({ message: 'Announcement updated', announcement: rows[0] });
  } catch (err) {
    console.error('Update announcement error:', err);
    res.status(500).json({ message: 'Failed to update announcement' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM journal_announcements WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Announcement deleted' });
  } catch (err) {
    console.error('Delete announcement error:', err);
    res.status(500).json({ message: 'Failed to delete announcement' });
  }
});

module.exports = router;
