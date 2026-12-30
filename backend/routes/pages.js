const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { toBool } = require('../utils/helpers');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const journalId = req.query.journal_id;
    if (!journalId) return res.status(400).json({ message: 'journal_id is required' });
    const conditions = ['journal_id = ?'];
    const params = [journalId];
    if (req.query.all !== '1') conditions.push('is_published = 1');
    if (req.query.page_key) { conditions.push('page_key = ?'); params.push(req.query.page_key); }
    const [rows] = await pool.query(
      `SELECT * FROM journal_pages WHERE ${conditions.join(' AND ')} ORDER BY page_key ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get pages error:', err);
    res.status(500).json({ message: 'Failed to load pages' });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.page_key) return res.status(400).json({ message: 'journal_id and page_key are required' });
    const pool = getPool();
    const [r] = await pool.query(
      `INSERT INTO journal_pages (journal_id, page_key, title, page_heading, page_description, content, meta_title, meta_description, is_published, image)
       VALUES (?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE title=VALUES(title), page_heading=VALUES(page_heading), page_description=VALUES(page_description),
         content=VALUES(content), meta_title=VALUES(meta_title), meta_description=VALUES(meta_description),
         is_published=VALUES(is_published), image=VALUES(image)`,
      [b.journal_id, b.page_key, b.title || b.page_key, b.page_heading || b.title || b.page_key,
        b.page_description || '', b.content || '', b.meta_title || '', b.meta_description || '',
        toBool(b.is_published, true) ? 1 : 0, b.image || '']
    );
    const [rows] = await pool.query('SELECT * FROM journal_pages WHERE journal_id = ? AND page_key = ?', [b.journal_id, b.page_key]);
    res.status(r.insertId ? 201 : 200).json({ message: 'Page saved', page: rows[0] });
  } catch (err) {
    console.error('Create page error:', err);
    res.status(500).json({ message: 'Failed to save page' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [existing] = await pool.query('SELECT * FROM journal_pages WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Page not found' });
    const ex = existing[0];
    await pool.query(
      `UPDATE journal_pages SET title=?, page_heading=?, page_description=?, content=?, meta_title=?, meta_description=?, is_published=?, image=? WHERE id=?`,
      [b.title ?? ex.title, b.page_heading ?? ex.page_heading ?? b.title ?? ex.title,
        b.page_description ?? ex.page_description ?? '', b.content ?? ex.content,
        b.meta_title ?? ex.meta_title, b.meta_description ?? ex.meta_description,
        b.is_published !== undefined ? (toBool(b.is_published) ? 1 : 0) : ex.is_published,
        b.image ?? ex.image ?? '', id]
    );
    await pool.query('INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, details) VALUES (?,?,?,?,?)', [
      req.admin.id, 'Updated journal page', 'journal_page', id, ex.page_key,
    ]);
    const [rows] = await pool.query('SELECT * FROM journal_pages WHERE id = ?', [id]);
    res.json({ message: 'Page saved', page: rows[0] });
  } catch (err) {
    console.error('Update page error:', err);
    res.status(500).json({ message: 'Failed to save page' });
  }
});

module.exports = router;
