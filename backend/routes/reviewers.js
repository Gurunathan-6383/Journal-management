const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { toInt } = require('../utils/helpers');

const router = express.Router();

router.get('/', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const conditions = [];
    const params = [];
    if (req.query.journal_id) { conditions.push('r.journal_id = ?'); params.push(toInt(req.query.journal_id)); }
    if (req.query.status && req.query.status !== 'all') { conditions.push('r.status = ?'); params.push(req.query.status); }
    if (req.query.search) {
      conditions.push('(r.full_name LIKE ? OR r.email LIKE ? OR r.affiliation LIKE ? OR r.expertise LIKE ?)');
      const q = `%${req.query.search}%`;
      params.push(q, q, q, q);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT r.*, j.full_name AS journal_name, j.short_name AS journal_short_name
       FROM reviewers r LEFT JOIN journals j ON j.id = r.journal_id ${where}
       ORDER BY r.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get reviewers error:', err);
    res.status(500).json({ message: 'Failed to load reviewers' });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.full_name || !b.email) {
      return res.status(400).json({ message: 'Journal, Reviewer Name and Email are required' });
    }
    const pool = getPool();
    const [r] = await pool.query(
      `INSERT INTO reviewers (journal_id, full_name, email, affiliation, expertise, status)
       VALUES (?,?,?,?,?,?)`,
      [toInt(b.journal_id), b.full_name, b.email, b.affiliation || '', b.expertise || '',
        b.status === 'inactive' ? 'inactive' : 'active']
    );
    const [rows] = await pool.query('SELECT * FROM reviewers WHERE id = ?', [r.insertId]);
    res.status(201).json({ message: 'Reviewer added', reviewer: rows[0] });
  } catch (err) {
    console.error('Create reviewer error:', err);
    res.status(500).json({ message: 'Failed to add reviewer' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM reviewers WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Reviewer not found' });
    const e = ex[0];
    await pool.query(
      `UPDATE reviewers SET journal_id=?, full_name=?, email=?, affiliation=?, expertise=?, status=? WHERE id=?`,
      [b.journal_id ? toInt(b.journal_id) : e.journal_id, b.full_name ?? e.full_name, b.email ?? e.email,
        b.affiliation ?? e.affiliation, b.expertise ?? e.expertise, b.status ?? e.status, id]
    );
    const [rows] = await pool.query('SELECT * FROM reviewers WHERE id = ?', [id]);
    res.json({ message: 'Reviewer updated', reviewer: rows[0] });
  } catch (err) {
    console.error('Update reviewer error:', err);
    res.status(500).json({ message: 'Failed to update reviewer' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM reviewers WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Reviewer deleted' });
  } catch (err) {
    console.error('Delete reviewer error:', err);
    res.status(500).json({ message: 'Failed to delete reviewer' });
  }
});

module.exports = router;
