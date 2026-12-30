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
    if (req.query.journal_id) { conditions.push('journal_id = ?'); params.push(toInt(req.query.journal_id)); }
    if (req.query.all !== '1') conditions.push('is_active = 1');
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT e.*, j.short_name AS journal_short_name, j.full_name AS journal_full_name
       FROM editorial_board e LEFT JOIN journals j ON j.id = e.journal_id ${where}
       ORDER BY e.display_order ASC, e.id ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get editorial board error:', err);
    res.status(500).json({ message: 'Failed to load editorial board' });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.full_name) return res.status(400).json({ message: 'Journal and full name are required' });
    const pool = getPool();
    const [r] = await pool.query(
      `INSERT INTO editorial_board (journal_id, full_name, designation, qualification, affiliation, country, specialization, email, profile_photo, bio, editor_type, display_order, is_active)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [toInt(b.journal_id), b.full_name, b.designation || '', b.qualification || '', b.affiliation || '',
        b.country || '', b.specialization || '', b.email || '', b.profile_photo || '', b.bio || '',
        b.editor_type || 'Editorial Board Member', toInt(b.display_order, 0), toBool(b.is_active, true) ? 1 : 0]
    );
    const [rows] = await pool.query('SELECT * FROM editorial_board WHERE id = ?', [r.insertId]);
    res.status(201).json({ message: 'Editor added', editor: rows[0] });
  } catch (err) {
    console.error('Create editor error:', err);
    res.status(500).json({ message: 'Failed to add editor' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM editorial_board WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Editor not found' });
    await pool.query(
      `UPDATE editorial_board SET journal_id=?, full_name=?, designation=?, qualification=?, affiliation=?, country=?,
       specialization=?, email=?, profile_photo=?, bio=?, editor_type=?, display_order=?, is_active=? WHERE id=?`,
      [b.journal_id ? toInt(b.journal_id) : ex[0].journal_id, b.full_name ?? ex[0].full_name,
        b.designation ?? ex[0].designation, b.qualification ?? ex[0].qualification,
        b.affiliation ?? ex[0].affiliation, b.country ?? ex[0].country,
        b.specialization ?? ex[0].specialization, b.email ?? ex[0].email,
        b.profile_photo ?? ex[0].profile_photo, b.bio ?? ex[0].bio,
        b.editor_type ?? ex[0].editor_type, b.display_order !== undefined ? toInt(b.display_order) : ex[0].display_order,
        b.is_active !== undefined ? (toBool(b.is_active) ? 1 : 0) : ex[0].is_active, id]
    );
    const [rows] = await pool.query('SELECT * FROM editorial_board WHERE id = ?', [id]);
    res.json({ message: 'Editor updated', editor: rows[0] });
  } catch (err) {
    console.error('Update editor error:', err);
    res.status(500).json({ message: 'Failed to update editor' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM editorial_board WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Editor deleted' });
  } catch (err) {
    console.error('Delete editor error:', err);
    res.status(500).json({ message: 'Failed to delete editor' });
  }
});

module.exports = router;
