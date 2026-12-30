const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { toBool, toInt } = require('../utils/helpers');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const pageKey = req.query.page_key;
    const where = pageKey ? 'WHERE page_key = ?' : '';
    const params = pageKey ? [pageKey] : [];
    const [rows] = await pool.query(
      `SELECT * FROM page_sections ${where} ORDER BY sort_order ASC, id ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get sections error:', err);
    res.status(500).json({ message: 'Failed to load sections' });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.page_key || !b.section_key || !b.label) {
      return res.status(400).json({ message: 'page_key, section_key and label are required' });
    }
    const pool = getPool();
    const [r] = await pool.query(
      `INSERT INTO page_sections (page_key, section_key, label, heading, subheading, content, html_content,
        background_color, text_color, font_size, text_align, image, image_position, image_width,
        padding_top, padding_bottom, margin_top, margin_bottom, width, is_visible, sort_order)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE label=VALUES(label), heading=VALUES(heading)`,
      [b.page_key, b.section_key, b.label, b.heading || '', b.subheading || '', b.content || '', b.html_content || '',
        b.background_color || '', b.text_color || '', toInt(b.font_size, 16), b.text_align || 'left',
        b.image || '', b.image_position || 'none', toInt(b.image_width, 100),
        toInt(b.padding_top, 64), toInt(b.padding_bottom, 64), toInt(b.margin_top, 0), toInt(b.margin_bottom, 0),
        b.width || 'container', toBool(b.is_visible, true) ? 1 : 0, toInt(b.sort_order, 0)]
    );
    const [rows] = await pool.query('SELECT * FROM page_sections WHERE page_key = ? AND section_key = ?', [b.page_key, b.section_key]);
    res.status(201).json({ message: 'Section saved', section: rows[0] });
  } catch (err) {
    console.error('Create section error:', err);
    res.status(500).json({ message: 'Failed to save section' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM page_sections WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Section not found' });
    const cur = ex[0];
    await pool.query(
      `UPDATE page_sections SET label=?, heading=?, subheading=?, content=?, html_content=?,
        background_color=?, text_color=?, font_size=?, text_align=?, image=?, image_position=?, image_width=?,
        padding_top=?, padding_bottom=?, margin_top=?, margin_bottom=?, width=?, is_visible=?, sort_order=? WHERE id=?`,
      [b.label ?? cur.label, b.heading ?? cur.heading, b.subheading ?? cur.subheading,
        b.content ?? cur.content, b.html_content ?? cur.html_content,
        b.background_color ?? cur.background_color, b.text_color ?? cur.text_color,
        b.font_size !== undefined ? toInt(b.font_size) : cur.font_size, b.text_align ?? cur.text_align,
        b.image ?? cur.image, b.image_position ?? cur.image_position,
        b.image_width !== undefined ? toInt(b.image_width) : cur.image_width,
        b.padding_top !== undefined ? toInt(b.padding_top) : cur.padding_top,
        b.padding_bottom !== undefined ? toInt(b.padding_bottom) : cur.padding_bottom,
        b.margin_top !== undefined ? toInt(b.margin_top) : cur.margin_top,
        b.margin_bottom !== undefined ? toInt(b.margin_bottom) : cur.margin_bottom,
        b.width ?? cur.width, b.is_visible !== undefined ? (toBool(b.is_visible) ? 1 : 0) : cur.is_visible,
        b.sort_order !== undefined ? toInt(b.sort_order) : cur.sort_order, id]
    );
    const [rows] = await pool.query('SELECT * FROM page_sections WHERE id = ?', [id]);
    res.json({ message: 'Section updated', section: rows[0] });
  } catch (err) {
    console.error('Update section error:', err);
    res.status(500).json({ message: 'Failed to update section' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM page_sections WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Section deleted' });
  } catch (err) {
    console.error('Delete section error:', err);
    res.status(500).json({ message: 'Failed to delete section' });
  }
});

module.exports = router;
