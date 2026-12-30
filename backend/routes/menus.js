const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { toBool, toInt, makeSlug } = require('../utils/helpers');

const router = express.Router();

// Reorder top-level or nested menu items atomically
router.put('/reorder', authRequired, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) return res.status(400).json({ message: 'No items to reorder' });
    const pool = getPool();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const it of items) {
        await conn.query('UPDATE journal_menus SET sort_order = ? WHERE id = ?', [toInt(it.sort_order, 0), toInt(it.id)]);
      }
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
    res.json({ message: 'Menu order updated' });
  } catch (err) {
    console.error('Reorder menus error:', err);
    res.status(500).json({ message: 'Failed to reorder menu items' });
  }
});

router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const journalId = req.query.journal_id;
    if (!journalId) return res.status(400).json({ message: 'journal_id is required' });
    const conditions = ['journal_id = ?'];
    const params = [toInt(journalId)];
    if (req.query.all !== '1') {
      conditions.push('is_visible = 1', "status = 'published'");
    }
    if (req.query.sidebar === '1') conditions.push('show_in_sidebar = 1');
    const [rows] = await pool.query(
      `SELECT * FROM journal_menus WHERE ${conditions.join(' AND ')} ORDER BY sort_order ASC, id ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get menus error:', err);
    res.status(500).json({ message: 'Failed to load menus' });
  }
});

async function syncJournalPage(pool, m) {
  if (m.menu_type === 'link' || !m.page_key) return;
  const pageKey = m.page_key || makeSlug(m.slug || m.label);
  const content = m.page_content || `<h2>${m.page_heading || m.page_title || m.label}</h2>`;
  await pool.query(
    `INSERT INTO journal_pages (journal_id, page_key, title, page_heading, page_description, content, meta_title, meta_description, is_published, image)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       title=VALUES(title), page_heading=VALUES(page_heading), page_description=VALUES(page_description),
       content=VALUES(content), meta_title=VALUES(meta_title), meta_description=VALUES(meta_description),
       is_published=VALUES(is_published), image=VALUES(image)`,
    [m.journal_id, pageKey, m.page_title || m.label, m.page_heading || m.page_title || m.label,
      m.page_description || '', content, m.seo_title || '', m.seo_description || '',
      m.status === 'draft' ? 0 : 1, m.image || '']
  );
}

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.label) return res.status(400).json({ message: 'journal_id and Menu Label are required' });
    const pool = getPool();
    const slug = b.slug || makeSlug(b.page_key || b.label);
    const pageKey = b.page_key || slug;
    const m = {
      journal_id: toInt(b.journal_id),
      label: b.label,
      slug,
      page_key: pageKey,
      parent_id: b.parent_id ? toInt(b.parent_id) : null,
      sort_order: toInt(b.sort_order, 0),
      menu_type: b.menu_type === 'link' ? 'link' : 'page',
      status: b.status === 'draft' ? 'draft' : 'published',
      page_title: b.page_title || b.label,
      page_heading: b.page_heading || b.page_title || b.label,
      page_description: b.page_description || '',
      page_content: b.page_content || '',
      seo_title: b.seo_title || '',
      seo_description: b.seo_description || '',
      is_visible: toBool(b.is_visible, true) ? 1 : 0,
      show_in_sidebar: toBool(b.show_in_sidebar, true) ? 1 : 0,
      link_url: b.link_url || '',
      image: b.image || '',
    };
    const [result] = await pool.query(
      `INSERT INTO journal_menus
       (journal_id, label, slug, page_key, parent_id, sort_order, menu_type, status,
        page_title, page_heading, page_description, page_content, seo_title, seo_description,
        is_visible, show_in_sidebar, link_url, image)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [m.journal_id, m.label, m.slug, m.page_key, m.parent_id, m.sort_order, m.menu_type, m.status,
        m.page_title, m.page_heading, m.page_description, m.page_content, m.seo_title, m.seo_description,
        m.is_visible, m.show_in_sidebar, m.link_url, m.image]
    );
    m.id = result.insertId;
    if (m.menu_type === 'page') await syncJournalPage(pool, m);
    const [rows] = await pool.query('SELECT * FROM journal_menus WHERE id = ?', [m.id]);
    res.status(201).json({ message: 'Menu item created', menu: rows[0] });
  } catch (err) {
    console.error('Create menu error:', err);
    res.status(500).json({ message: 'Failed to create menu item' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [existing] = await pool.query('SELECT * FROM journal_menus WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Menu item not found' });
    const ex = existing[0];
    const m = {
      journal_id: ex.journal_id,
      label: b.label ?? ex.label,
      slug: b.slug ?? ex.slug ?? makeSlug(b.label || ex.label),
      page_key: b.page_key ?? ex.page_key,
      parent_id: b.parent_id === undefined ? ex.parent_id : (b.parent_id ? toInt(b.parent_id) : null),
      sort_order: b.sort_order !== undefined ? toInt(b.sort_order, 0) : ex.sort_order,
      menu_type: b.menu_type ?? ex.menu_type ?? 'page',
      status: b.status ?? ex.status ?? 'published',
      page_title: b.page_title ?? ex.page_title ?? b.label ?? ex.label,
      page_heading: b.page_heading ?? ex.page_heading ?? b.page_title ?? ex.page_title ?? b.label ?? ex.label,
      page_description: b.page_description ?? ex.page_description ?? '',
      page_content: b.page_content ?? ex.page_content ?? '',
      seo_title: b.seo_title ?? ex.seo_title ?? '',
      seo_description: b.seo_description ?? ex.seo_description ?? '',
      is_visible: b.is_visible !== undefined ? (toBool(b.is_visible) ? 1 : 0) : (ex.is_visible ?? 1),
      show_in_sidebar: b.show_in_sidebar !== undefined ? (toBool(b.show_in_sidebar) ? 1 : 0) : (ex.show_in_sidebar ?? 1),
      link_url: b.link_url ?? ex.link_url ?? '',
      image: b.image ?? ex.image ?? '',
    };
    if (!m.page_key) m.page_key = m.slug || makeSlug(m.label);
    await pool.query(
      `UPDATE journal_menus SET label=?, slug=?, page_key=?, parent_id=?, sort_order=?, menu_type=?, status=?,
        page_title=?, page_heading=?, page_description=?, page_content=?, seo_title=?, seo_description=?,
        is_visible=?, show_in_sidebar=?, link_url=?, image=? WHERE id=?`,
      [m.label, m.slug, m.page_key, m.parent_id, m.sort_order, m.menu_type, m.status,
        m.page_title, m.page_heading, m.page_description, m.page_content, m.seo_title, m.seo_description,
        m.is_visible, m.show_in_sidebar, m.link_url, m.image, id]
    );
    if (m.menu_type === 'page') await syncJournalPage(pool, m);
    const [rows] = await pool.query('SELECT * FROM journal_menus WHERE id = ?', [id]);
    res.json({ message: 'Menu item updated', menu: rows[0] });
  } catch (err) {
    console.error('Update menu error:', err);
    res.status(500).json({ message: 'Failed to update menu item' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await getPool().query('DELETE FROM journal_menus WHERE id = ? OR parent_id = ?', [id, id]);
    res.json({ message: 'Menu item deleted' });
  } catch (err) {
    console.error('Delete menu error:', err);
    res.status(500).json({ message: 'Failed to delete menu item' });
  }
});

module.exports = router;
