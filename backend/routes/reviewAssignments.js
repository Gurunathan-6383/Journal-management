const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { toInt } = require('../utils/helpers');

const router = express.Router();

const SELECT_SQL = `SELECT ra.*, s.reference_number, s.article_title, s.author_name,
  r.full_name AS reviewer_name, r.email AS reviewer_email, r.affiliation AS reviewer_affiliation,
  j.short_name AS journal_short_name, j.full_name AS journal_name
  FROM review_assignments ra
  LEFT JOIN submissions s ON s.id = ra.submission_id
  LEFT JOIN reviewers r ON r.id = ra.reviewer_id
  LEFT JOIN journals j ON j.id = ra.journal_id`;

router.get('/', authRequired, async (req, res) => {
  try {
    const conditions = [];
    const params = [];
    if (req.query.journal_id) { conditions.push('ra.journal_id = ?'); params.push(toInt(req.query.journal_id)); }
    if (req.query.submission_id) { conditions.push('ra.submission_id = ?'); params.push(toInt(req.query.submission_id)); }
    if (req.query.status && req.query.status !== 'all') { conditions.push('ra.review_status = ?'); params.push(req.query.status); }
    if (req.query.search) {
      conditions.push('(s.article_title LIKE ? OR s.reference_number LIKE ? OR r.full_name LIKE ?)');
      const q = `%${req.query.search}%`;
      params.push(q, q, q);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await getPool().query(`${SELECT_SQL} ${where} ORDER BY ra.id DESC`, params);
    res.json(rows);
  } catch (err) {
    console.error('Get review assignments error:', err);
    res.status(500).json({ message: 'Failed to load review assignments' });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.submission_id || !b.reviewer_id) {
      return res.status(400).json({ message: 'Journal, Submission and Reviewer are required' });
    }
    const pool = getPool();
    const [r] = await pool.query(
      `INSERT INTO review_assignments
       (journal_id, submission_id, reviewer_id, assignment_date, review_deadline, review_status, review_comments)
       VALUES (?,?,?,?,?,?,?)`,
      [toInt(b.journal_id), toInt(b.submission_id), toInt(b.reviewer_id),
        b.assignment_date || null, b.review_deadline || null, b.review_status || 'Assigned', b.review_comments || '']
    );
    const [rows] = await pool.query(`${SELECT_SQL} WHERE ra.id = ?`, [r.insertId]);
    res.status(201).json({ message: 'Reviewer assigned', assignment: rows[0] });
  } catch (err) {
    console.error('Create review assignment error:', err);
    res.status(500).json({ message: 'Failed to assign reviewer' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM review_assignments WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Assignment not found' });
    const e = ex[0];
    await pool.query(
      `UPDATE review_assignments SET journal_id=?, submission_id=?, reviewer_id=?, assignment_date=?,
       review_deadline=?, review_status=?, review_comments=? WHERE id=?`,
      [b.journal_id ? toInt(b.journal_id) : e.journal_id, b.submission_id ? toInt(b.submission_id) : e.submission_id,
        b.reviewer_id ? toInt(b.reviewer_id) : e.reviewer_id,
        b.assignment_date !== undefined ? (b.assignment_date || null) : e.assignment_date,
        b.review_deadline !== undefined ? (b.review_deadline || null) : e.review_deadline,
        b.review_status ?? e.review_status, b.review_comments ?? e.review_comments, id]
    );
    const [rows] = await pool.query(`${SELECT_SQL} WHERE ra.id = ?`, [id]);
    res.json({ message: 'Review assignment updated', assignment: rows[0] });
  } catch (err) {
    console.error('Update review assignment error:', err);
    res.status(500).json({ message: 'Failed to update assignment' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM review_assignments WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Review assignment deleted' });
  } catch (err) {
    console.error('Delete review assignment error:', err);
    res.status(500).json({ message: 'Failed to delete assignment' });
  }
});

module.exports = router;
