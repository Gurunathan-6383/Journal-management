const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'uploads');

router.get('/', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM media ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    console.error('Get media error:', err);
    res.status(500).json({ message: 'Failed to load media' });
  }
});

router.post('/upload', authRequired, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    try {
      const filePath = `/uploads/${path.basename(req.file.destination)}/${req.file.filename}`;
      const pool = getPool();
      const [result] = await pool.query(
        `INSERT INTO media (file_name, original_name, file_path, file_type, mime_type, size_bytes, alt_text)
         VALUES (?,?,?,?,?,?,?)`,
        [req.file.filename, req.file.originalname, filePath, path.extname(req.file.originalname).replace('.', '').toLowerCase(),
          req.file.mimetype, req.file.size, req.body.alt_text || '']
      );
      const [rows] = await pool.query('SELECT * FROM media WHERE id = ?', [result.insertId]);
      res.status(201).json({ message: 'File uploaded', media: rows[0] });
    } catch (e) {
      console.error('Media upload error:', e);
      res.status(500).json({ message: 'Failed to save media record' });
    }
  });
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM media WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Media not found' });
    await pool.query('UPDATE media SET alt_text = ? WHERE id = ?', [b.alt_text ?? ex[0].alt_text, id]);
    const [rows] = await pool.query('SELECT * FROM media WHERE id = ?', [id]);
    res.json({ message: 'Media updated', media: rows[0] });
  } catch (err) {
    console.error('Update media error:', err);
    res.status(500).json({ message: 'Failed to update media' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM media WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Media not found' });
    const fullPath = path.join(__dirname, '..', rows[0].file_path);
    if (fullPath.startsWith(uploadDir) && fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    await pool.query('DELETE FROM media WHERE id = ?', [id]);
    res.json({ message: 'Media deleted' });
  } catch (err) {
    console.error('Delete media error:', err);
    res.status(500).json({ message: 'Failed to delete media' });
  }
});

module.exports = router;
