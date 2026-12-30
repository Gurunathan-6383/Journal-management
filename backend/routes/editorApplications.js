const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { refNum, toInt } = require('../utils/helpers');

const router = express.Router();

// Public submit
router.post('/', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.full_name || !b.email) return res.status(400).json({ message: 'Full name and email are required' });
    const pool = getPool();
    const [r] = await pool.query(
      `INSERT INTO editor_applications (title, full_name, email, phone, country, journal_id, affiliation, specialization, qualification, cv_path)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [b.title || '', b.full_name, b.email, b.phone || '', b.country || '',
        b.journal_id ? toInt(b.journal_id) : null, b.affiliation || '', b.specialization || '',
        b.qualification || '', b.cv_path || '']
    );
    res.status(201).json({ message: 'Application submitted successfully', reference_number: `EAPP-${String(r.insertId).padStart(5, '0')}`, id: r.insertId });
  } catch (err) {
    console.error('Editor application error:', err);
    res.status(500).json({ message: 'Failed to submit application' });
  }
});

// Admin list
router.get('/', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT ea.*, j.full_name AS journal_name, j.short_name AS journal_short_name
       FROM editor_applications ea LEFT JOIN journals j ON j.id = ea.journal_id
       ORDER BY ea.id DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('Get editor applications error:', err);
    res.status(500).json({ message: 'Failed to load applications' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM editor_applications WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Application not found' });
    await pool.query('UPDATE editor_applications SET status=?, admin_notes=? WHERE id=?', [
      b.status ?? ex[0].status, b.admin_notes ?? ex[0].admin_notes, id,
    ]);
    const [rows] = await pool.query('SELECT * FROM editor_applications WHERE id = ?', [id]);
    res.json({ message: 'Application updated', application: rows[0] });
  } catch (err) {
    console.error('Update application error:', err);
    res.status(500).json({ message: 'Failed to update application' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM editor_applications WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Application deleted' });
  } catch (err) {
    console.error('Delete application error:', err);
    res.status(500).json({ message: 'Failed to delete application' });
  }
});

module.exports = router;
