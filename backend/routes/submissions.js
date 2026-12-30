const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { refNum, toBool, toInt } = require('../utils/helpers');

const router = express.Router();

// Public submit
router.post('/', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.article_title || !b.author_name || !b.email) {
      return res.status(400).json({ message: 'Journal, article title, author name and email are required' });
    }
    const reference = refNum();
    const pool = getPool();
    const [r] = await pool.query(
      `INSERT INTO submissions (
        reference_number, journal_id, article_title, author_name, email, phone, country, affiliation,
        abstract, keywords, manuscript_path, cover_letter, declaration, status
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'Pending')`,
      [reference, toInt(b.journal_id), b.article_title, b.author_name, b.email, b.phone || '',
        b.country || '', b.affiliation || '', b.abstract || '', b.keywords || '',
        b.manuscript_path || '', b.cover_letter || '', toBool(b.declaration) ? 1 : 0]
    );
    if (b.manuscript_path) {
      await pool.query(
        'INSERT INTO submission_files (submission_id, file_path, file_type, original_name) VALUES (?,?,?,?)',
        [r.insertId, b.manuscript_path, b.manuscript_type || '', b.manuscript_name || '']
      );
    }
    res.status(201).json({ message: 'Manuscript submitted successfully', reference_number: reference, id: r.insertId });
  } catch (err) {
    console.error('Submit manuscript error:', err);
    res.status(500).json({ message: 'Failed to submit manuscript' });
  }
});

// Admin list with search/filter
router.get('/', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const conditions = [];
    const params = [];
    if (req.query.status && req.query.status !== 'all') { conditions.push('s.status = ?'); params.push(req.query.status); }
    if (req.query.journal_id) { conditions.push('s.journal_id = ?'); params.push(toInt(req.query.journal_id)); }
    if (req.query.search) {
      conditions.push('(s.article_title LIKE ? OR s.author_name LIKE ? OR s.email LIKE ? OR s.reference_number LIKE ?)');
      const q = `%${req.query.search}%`;
      params.push(q, q, q, q);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT s.*, j.short_name AS journal_short_name, j.full_name AS journal_full_name
       FROM submissions s LEFT JOIN journals j ON j.id = s.journal_id ${where} ORDER BY s.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get submissions error:', err);
    res.status(500).json({ message: 'Failed to load submissions' });
  }
});

router.get('/:id', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM submissions WHERE id = ?', [Number(req.params.id)]);
    if (!rows.length) return res.status(404).json({ message: 'Submission not found' });
    const [files] = await pool.query('SELECT * FROM submission_files WHERE submission_id = ?', [rows[0].id]);
    res.json({ ...rows[0], files });
  } catch (err) {
    console.error('Get submission error:', err);
    res.status(500).json({ message: 'Failed to load submission' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM submissions WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Submission not found' });
    await pool.query(
      'UPDATE submissions SET status=?, editorial_comments=?, assigned_editor=? WHERE id=?',
      [b.status ?? ex[0].status, b.editorial_comments ?? ex[0].editorial_comments, b.assigned_editor ?? ex[0].assigned_editor, id]
    );
    const [rows] = await pool.query('SELECT * FROM submissions WHERE id = ?', [id]);
    res.json({ message: 'Submission updated', submission: rows[0] });
  } catch (err) {
    console.error('Update submission error:', err);
    res.status(500).json({ message: 'Failed to update submission' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM submissions WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Submission deleted' });
  } catch (err) {
    console.error('Delete submission error:', err);
    res.status(500).json({ message: 'Failed to delete submission' });
  }
});

module.exports = router;
