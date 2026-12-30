const express = require('express');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { makeSlug, toBool, toInt } = require('../utils/helpers');
const { initializeJournal } = require('../utils/journalInit');

const router = express.Router();

function resolveStatus(body = {}, existing = {}) {
  const website = body.website_status ?? existing.website_status ?? (body.status ?? existing.status ?? 'active');
  const publication = body.publication_status ?? existing.publication_status ?? 'active';
  const enabled = body.enabled !== undefined ? toBool(body.enabled, true) : (existing.enabled !== undefined ? Boolean(existing.enabled) : true);
  const web = String(website) === 'inactive' ? 'inactive' : 'active';
  const pub = String(publication) === 'inactive' ? 'inactive' : 'active';
  // Public visibility is disabled when either website status is inactive or the Active checkbox is off.
  const status = web === 'active' && enabled ? 'active' : 'inactive';
  return { web, pub, enabled: enabled ? 1 : 0, status };
}

// Public list
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const all = req.query.all === '1';
    const where = all ? '' : "WHERE status = 'active' AND website_status = 'active' AND enabled = 1";
    const [rows] = await pool.query(
      `SELECT id, full_name, short_name, slug, issn_print, issn_online, cover_image, logo_image,
              started_year, publication_frequency, publication_format, publication_language, subject_area,
              review_process, open_access_status, publisher_name, contact_email, short_description,
              about_journal, aims_scope, homepage_intro, journal_info, additional_content,
              status, website_status, publication_status, enabled, meta_title, meta_description,
              display_order, created_at
       FROM journals ${where} ORDER BY display_order ASC, full_name ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('List journals error:', err);
    res.status(500).json({ message: 'Failed to fetch journals' });
  }
});

// Public/admin detail by id or slug
router.get('/:idOrSlug', async (req, res) => {
  try {
    const pool = getPool();
    const key = req.params.idOrSlug;
    const isNum = /^\d+$/.test(key);
    const [rows] = await pool.query(
      `SELECT * FROM journals WHERE ${isNum ? 'id = ?' : 'slug = ?'} LIMIT 1`,
      [isNum ? Number(key) : key]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Journal not found' });
    const j = rows[0];
    if (req.query.preview !== '1' && (j.status !== 'active' || j.website_status === 'inactive' || !j.enabled)) {
      return res.status(404).json({ message: 'Journal not found' });
    }
    res.json(j);
  } catch (err) {
    console.error('Get journal error:', err);
    res.status(500).json({ message: 'Failed to fetch journal' });
  }
});

router.post('/', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.full_name || !String(b.full_name).trim()) return res.status(400).json({ message: 'Journal Name is required' });
    if (!b.contact_email || !String(b.contact_email).trim()) return res.status(400).json({ message: 'Contact Email is required' });
    const slug = makeSlug(b.slug || b.full_name);
    if (!slug) return res.status(400).json({ message: 'A valid Journal Slug could not be generated' });
    const pool = getPool();
    const [dup] = await pool.query('SELECT id FROM journals WHERE slug = ?', [slug]);
    if (dup.length > 0) return res.status(400).json({ message: 'Slug already exists. Please use a different slug.' });
    const st = resolveStatus(b);

    const [result] = await pool.query(
      `INSERT INTO journals (
        full_name, short_name, slug, issn_print, issn_online, cover_image, logo_image, started_year,
        publication_frequency, publication_format, publication_language, subject_area, review_process,
        open_access_status, publisher_name, contact_email, short_description, about_journal, aims_scope,
        homepage_intro, journal_info, additional_content, status, website_status, publication_status, enabled,
        meta_title, meta_description, display_order
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        b.full_name, b.short_name || b.full_name, slug, b.issn_print || '', b.issn_online || '',
        b.cover_image || '', b.logo_image || '', b.started_year || '',
        b.publication_frequency || '', b.publication_format || '', b.publication_language || 'English',
        b.subject_area || '', b.review_process || '', toBool(b.open_access_status, true) ? 1 : 0,
        b.publisher_name || '', b.contact_email, b.short_description || '',
        b.about_journal || '', b.aims_scope || '', b.homepage_intro || '', b.journal_info || '',
        b.additional_content || '', st.status, st.web, st.pub, st.enabled,
        b.meta_title || '', b.meta_description || '', toInt(b.display_order, 0),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM journals WHERE id = ?', [result.insertId]);
    await initializeJournal(pool, result.insertId, rows[0]);
    await pool.query('INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, details) VALUES (?,?,?,?,?)', [
      req.admin.id, 'Created journal', 'journal', result.insertId, b.full_name,
    ]);

    const [fresh] = await pool.query('SELECT * FROM journals WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Journal created', journal: fresh[0] });
  } catch (err) {
    console.error('Create journal error:', err);
    res.status(500).json({ message: 'Failed to create journal' });
  }
});

router.put('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [existing] = await pool.query('SELECT * FROM journals WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Journal not found' });
    const ex = existing[0];

    const slug = makeSlug(b.slug || b.full_name || ex.slug);
    if (!slug) return res.status(400).json({ message: 'Invalid slug' });
    const [dup] = await pool.query('SELECT id FROM journals WHERE slug = ? AND id <> ?', [slug, id]);
    if (dup.length > 0) return res.status(400).json({ message: 'Slug already exists' });
    const st = resolveStatus(b, ex);

    await pool.query(
      `UPDATE journals SET
        full_name=?, short_name=?, slug=?, issn_print=?, issn_online=?, cover_image=?, logo_image=?, started_year=?,
        publication_frequency=?, publication_format=?, publication_language=?, subject_area=?, review_process=?,
        open_access_status=?, publisher_name=?, contact_email=?, short_description=?, about_journal=?, aims_scope=?,
        homepage_intro=?, journal_info=?, additional_content=?, status=?, website_status=?, publication_status=?, enabled=?,
        meta_title=?, meta_description=?, display_order=?
       WHERE id=?`,
      [
        b.full_name ?? ex.full_name,
        b.short_name ?? ex.short_name,
        slug,
        b.issn_print ?? ex.issn_print,
        b.issn_online ?? ex.issn_online,
        b.cover_image ?? ex.cover_image,
        b.logo_image ?? ex.logo_image,
        b.started_year ?? ex.started_year,
        b.publication_frequency ?? ex.publication_frequency,
        b.publication_format ?? ex.publication_format,
        b.publication_language ?? ex.publication_language,
        b.subject_area ?? ex.subject_area,
        b.review_process ?? ex.review_process,
        b.open_access_status !== undefined ? (toBool(b.open_access_status) ? 1 : 0) : ex.open_access_status,
        b.publisher_name ?? ex.publisher_name,
        b.contact_email ?? ex.contact_email,
        b.short_description ?? ex.short_description,
        b.about_journal ?? ex.about_journal,
        b.aims_scope ?? ex.aims_scope,
        b.homepage_intro ?? ex.homepage_intro,
        b.journal_info ?? ex.journal_info,
        b.additional_content ?? ex.additional_content,
        st.status, st.web, st.pub, st.enabled,
        b.meta_title ?? ex.meta_title,
        b.meta_description ?? ex.meta_description,
        b.display_order !== undefined ? toInt(b.display_order, 0) : ex.display_order,
        id,
      ]
    );

    await pool.query(
      `INSERT INTO journal_settings (journal_id, website_status, publication_status, seo_title, seo_description)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE website_status=VALUES(website_status), publication_status=VALUES(publication_status)`,
      [id, st.web, st.pub, b.meta_title ?? ex.meta_title, b.meta_description ?? ex.meta_description]
    );
    await initializeJournal(pool, id, b.full_name ? { ...ex, ...b } : ex);
    await pool.query('INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, details) VALUES (?,?,?,?,?)', [
      req.admin.id, 'Updated journal', 'journal', id, b.full_name || ex.full_name,
    ]);
    const [rows] = await pool.query('SELECT * FROM journals WHERE id = ?', [id]);
    res.json({ message: 'Journal updated', journal: rows[0] });
  } catch (err) {
    console.error('Update journal error:', err);
    res.status(500).json({ message: 'Failed to update journal' });
  }
});

router.delete('/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const pool = getPool();
    const [existing] = await pool.query('SELECT id, full_name FROM journals WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Journal not found' });
    await pool.query('DELETE FROM journals WHERE id = ?', [id]);
    await pool.query('INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, details) VALUES (?,?,?,?,?)', [
      req.admin.id, 'Deleted journal', 'journal', id, existing[0].full_name,
    ]);
    res.json({ message: 'Journal deleted' });
  } catch (err) {
    console.error('Delete journal error:', err);
    res.status(500).json({ message: 'Failed to delete journal' });
  }
});

module.exports = router;
