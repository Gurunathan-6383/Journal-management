const express = require('express');
const path = require('path');
const { getPool } = require('../config/db');
const { authRequired } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { toBool, toInt } = require('../utils/helpers');

const router = express.Router();

const DOC_TYPES = { '.pdf': 'pdf', '.doc': 'doc', '.docx': 'docx' };

async function syncArticleDocuments(pool, articleId, journalId, docRow) {
  const [docs] = await pool.query('SELECT * FROM article_documents WHERE article_id = ? ORDER BY id ASC', [articleId]);
  const pdf = docs.find((d) => d.file_type === 'pdf')?.file_path || '';
  const word = docs.find((d) => ['doc', 'docx'].includes(d.file_type))?.file_path || '';
  await pool.query('UPDATE articles SET pdf_path = ?, word_path = ? WHERE id = ?', [pdf, word, articleId]);
  return docs;
}

// ---------------- VOLUMES ----------------
router.get('/volumes', async (req, res) => {
  try {
    const pool = getPool();
    const conditions = [];
    const params = [];
    if (req.query.journal_id) { conditions.push('v.journal_id = ?'); params.push(toInt(req.query.journal_id)); }
    if (req.query.all !== '1') conditions.push("v.status = 'published'");
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT v.*, j.short_name AS journal_short_name, j.slug AS journal_slug FROM volumes v
       LEFT JOIN journals j ON j.id = v.journal_id ${where}
       ORDER BY v.year DESC, v.volume_number DESC, v.display_order ASC, v.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get volumes error:', err);
    res.status(500).json({ message: 'Failed to load volumes' });
  }
});

router.put('/volumes/reorder', authRequired, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) return res.status(400).json({ message: 'No items to reorder' });
    const pool = getPool();
    for (const it of items) {
      await pool.query('UPDATE volumes SET display_order = ? WHERE id = ?', [toInt(it.display_order, 0), toInt(it.id)]);
    }
    res.json({ message: 'Volume order updated' });
  } catch (err) {
    console.error('Reorder volumes error:', err);
    res.status(500).json({ message: 'Failed to reorder volumes' });
  }
});

router.post('/volumes', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.volume_number || !b.year) return res.status(400).json({ message: 'Journal, volume number and year are required' });
    const pool = getPool();
    const [res1] = await pool.query(
      `INSERT INTO volumes (journal_id, volume_number, year, title, description, cover_image, status, display_order)
       VALUES (?,?,?,?,?,?,?,?)`,
      [toInt(b.journal_id), b.volume_number, toInt(b.year), b.title || '', b.description || '', b.cover_image || '',
        b.status === 'draft' ? 'draft' : 'published', toInt(b.display_order, 0)]
    );
    const [rows] = await pool.query('SELECT * FROM volumes WHERE id = ?', [res1.insertId]);
    res.status(201).json({ message: 'Volume created', volume: rows[0] });
  } catch (err) {
    console.error('Create volume error:', err);
    res.status(500).json({ message: 'Failed to create volume' });
  }
});

router.put('/volumes/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM volumes WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Volume not found' });
    await pool.query(
      `UPDATE volumes SET journal_id=?, volume_number=?, year=?, title=?, description=?, cover_image=?, status=?, display_order=? WHERE id=?`,
      [b.journal_id ? toInt(b.journal_id) : ex[0].journal_id, b.volume_number ?? ex[0].volume_number,
        b.year !== undefined ? toInt(b.year) : ex[0].year, b.title ?? ex[0].title,
        b.description ?? ex[0].description, b.cover_image ?? ex[0].cover_image,
        b.status ?? ex[0].status, b.display_order !== undefined ? toInt(b.display_order) : ex[0].display_order, id]
    );
    const [rows] = await pool.query('SELECT * FROM volumes WHERE id = ?', [id]);
    res.json({ message: 'Volume updated', volume: rows[0] });
  } catch (err) {
    console.error('Update volume error:', err);
    res.status(500).json({ message: 'Failed to update volume' });
  }
});

router.delete('/volumes/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM volumes WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Volume deleted' });
  } catch (err) {
    console.error('Delete volume error:', err);
    res.status(500).json({ message: 'Failed to delete volume' });
  }
});

// ---------------- ISSUES ----------------
router.get('/issues', async (req, res) => {
  try {
    const pool = getPool();
    const conditions = [];
    const params = [];
    if (req.query.journal_id) { conditions.push('i.journal_id = ?'); params.push(toInt(req.query.journal_id)); }
    if (req.query.volume_id) { conditions.push('i.volume_id = ?'); params.push(toInt(req.query.volume_id)); }
    if (req.query.all !== '1') conditions.push("i.status = 'published'");
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT i.*, v.volume_number, v.year AS volume_year FROM issues i
       LEFT JOIN volumes v ON v.id = i.volume_id ${where}
       ORDER BY i.year DESC, i.volume_id DESC, i.display_order ASC, i.id DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error('Get issues error:', err);
    res.status(500).json({ message: 'Failed to load issues' });
  }
});

router.put('/issues/reorder', authRequired, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) return res.status(400).json({ message: 'No items to reorder' });
    const pool = getPool();
    for (const it of items) {
      await pool.query('UPDATE issues SET display_order = ? WHERE id = ?', [toInt(it.display_order, 0), toInt(it.id)]);
    }
    res.json({ message: 'Issue order updated' });
  } catch (err) {
    console.error('Reorder issues error:', err);
    res.status(500).json({ message: 'Failed to reorder issues' });
  }
});

router.post('/issues', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.volume_id || !b.issue_number) return res.status(400).json({ message: 'Journal, volume and issue number are required' });
    const pool = getPool();
    const [v] = await pool.query('SELECT year FROM volumes WHERE id = ?', [toInt(b.volume_id)]);
    const year = b.year ? toInt(b.year) : (v[0] ? v[0].year : new Date().getFullYear());
    const period = b.issue_period || b.month || '';
    const [r] = await pool.query(
      `INSERT INTO issues (journal_id, volume_id, issue_number, title, publication_date, month, issue_period, year, is_special, description, cover_image, status, display_order)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [toInt(b.journal_id), toInt(b.volume_id), b.issue_number, b.title || '', b.publication_date || null,
        period, period, year, toBool(b.is_special) ? 1 : 0, b.description || '', b.cover_image || '',
        b.status === 'draft' ? 'draft' : 'published', toInt(b.display_order, 0)]
    );
    const [rows] = await pool.query('SELECT * FROM issues WHERE id = ?', [r.insertId]);
    res.status(201).json({ message: 'Issue created', issue: rows[0] });
  } catch (err) {
    console.error('Create issue error:', err);
    res.status(500).json({ message: 'Failed to create issue' });
  }
});

router.put('/issues/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM issues WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Issue not found' });
    const period = b.issue_period ?? b.month ?? ex[0].issue_period ?? ex[0].month ?? '';
    await pool.query(
      `UPDATE issues SET journal_id=?, volume_id=?, issue_number=?, title=?, publication_date=?, month=?, issue_period=?, year=?,
       is_special=?, description=?, cover_image=?, status=?, display_order=? WHERE id=?`,
      [b.journal_id ? toInt(b.journal_id) : ex[0].journal_id, b.volume_id ? toInt(b.volume_id) : ex[0].volume_id,
        b.issue_number ?? ex[0].issue_number, b.title ?? ex[0].title,
        b.publication_date !== undefined ? (b.publication_date || null) : ex[0].publication_date,
        period, period, b.year !== undefined ? toInt(b.year) : ex[0].year,
        b.is_special !== undefined ? (toBool(b.is_special) ? 1 : 0) : ex[0].is_special,
        b.description ?? ex[0].description, b.cover_image ?? ex[0].cover_image,
        b.status ?? ex[0].status, b.display_order !== undefined ? toInt(b.display_order) : ex[0].display_order, id]
    );
    const [rows] = await pool.query('SELECT * FROM issues WHERE id = ?', [id]);
    res.json({ message: 'Issue updated', issue: rows[0] });
  } catch (err) {
    console.error('Update issue error:', err);
    res.status(500).json({ message: 'Failed to update issue' });
  }
});

router.delete('/issues/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM issues WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Issue deleted' });
  } catch (err) {
    console.error('Delete issue error:', err);
    res.status(500).json({ message: 'Failed to delete issue' });
  }
});

// ---------------- ARTICLES ----------------
async function getArticlesWithAuthors(pool, where = '', params = [], { limit, offset } = {}) {
  let paging = '';
  const pagingParams = [];
  if (Number.isFinite(limit) && limit > 0) {
    paging = ' LIMIT ?';
    pagingParams.push(limit);
    if (Number.isFinite(offset) && offset >= 0) {
      paging += ' OFFSET ?';
      pagingParams.push(offset);
    }
  }
  const [articles] = await pool.query(
    `SELECT a.*, v.volume_number, v.year AS volume_year, i.issue_number, i.title AS issue_title, j.short_name AS journal_short_name, j.slug AS journal_slug
     FROM articles a
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     LEFT JOIN journals j ON j.id = a.journal_id
     ${where}
     ORDER BY a.display_order ASC, a.id DESC${paging}`,
    [...params, ...pagingParams]
  );
  if (articles.length === 0) return articles;
  const ids = articles.map(a => a.id);
  const [authors] = await pool.query(
    `SELECT * FROM article_authors WHERE article_id IN (${ids.map(() => '?').join(',')}) ORDER BY sort_order ASC, id ASC`,
    ids
  );
  const byArticle = {};
  for (const au of authors) {
    if (!byArticle[au.article_id]) byArticle[au.article_id] = [];
    byArticle[au.article_id].push(au);
  }
  const [docs] = await pool.query(
    `SELECT * FROM article_documents WHERE article_id IN (${ids.map(() => '?').join(',')}) ORDER BY id ASC`,
    ids
  );
  const docsByArticle = {};
  for (const d of docs) {
    if (!docsByArticle[d.article_id]) docsByArticle[d.article_id] = [];
    docsByArticle[d.article_id].push(d);
  }
  return articles.map(a => ({
    ...a,
    authors_list: byArticle[a.id] || [],
    documents: docsByArticle[a.id] || [],
    pdf_url: a.pdf_path || (docsByArticle[a.id] || []).find(d => d.file_type === 'pdf')?.file_path || '',
    word_url: a.word_path || (docsByArticle[a.id] || []).find(d => ['doc', 'docx'].includes(d.file_type))?.file_path || '',
  }));
}

router.get('/articles', async (req, res) => {
  try {
    const pool = getPool();
    const conditions = [];
    const params = [];
    if (req.query.journal_id) { conditions.push('a.journal_id = ?'); params.push(toInt(req.query.journal_id)); }
    if (req.query.volume_id) { conditions.push('a.volume_id = ?'); params.push(toInt(req.query.volume_id)); }
    if (req.query.issue_id) { conditions.push('a.issue_id = ?'); params.push(toInt(req.query.issue_id)); }
    if (req.query.all !== '1') conditions.push("a.status = 'published'");
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    // Optional backward-compatible pagination (?limit=&offset=). Default remains full result for existing clients.
    const hasLimit = req.query.limit !== undefined && req.query.limit !== '';
    const limit = hasLimit ? Math.min(Math.max(toInt(req.query.limit, 50), 1), 200) : undefined;
    const offset = hasLimit ? Math.max(toInt(req.query.offset, 0), 0) : undefined;

    const articles = await getArticlesWithAuthors(pool, where, params, { limit, offset });
    res.json(articles);
  } catch (err) {
    console.error('Get articles error:', err);
    res.status(500).json({ message: 'Failed to load articles' });
  }
});

async function saveAuthors(pool, articleId, authorsInput) {
  await pool.query('DELETE FROM article_authors WHERE article_id = ?', [articleId]);
  let authors = authorsInput;
  if (typeof authors === 'string') {
    try { authors = JSON.parse(authors); } catch { authors = []; }
  }
  if (!Array.isArray(authors) || authors.length === 0) return;
  for (let i = 0; i < authors.length; i++) {
    const a = authors[i];
    const name = typeof a === 'string' ? a : (a.name || a.author_name || '');
    if (!name || !name.trim()) continue;
    const affiliation = typeof a === 'string' ? '' : (a.affiliation || '');
    const email = typeof a === 'string' ? '' : (a.email || '');
    await pool.query(
      'INSERT INTO article_authors (article_id, author_name, affiliation, email, is_corresponding, sort_order) VALUES (?,?,?,?,?,?)',
      [articleId, name.trim(), affiliation, email, toBool(a.is_corresponding) ? 1 : 0, i]
    );
  }
}

router.put('/articles/reorder', authRequired, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) return res.status(400).json({ message: 'No items to reorder' });
    const pool = getPool();
    for (const it of items) {
      await pool.query('UPDATE articles SET display_order = ? WHERE id = ?', [toInt(it.display_order, 0), toInt(it.id)]);
    }
    res.json({ message: 'Article order updated' });
  } catch (err) {
    console.error('Reorder articles error:', err);
    res.status(500).json({ message: 'Failed to reorder articles' });
  }
});

// Document upload / replace / download for PDF, DOC and DOCX
router.post('/articles/:id/documents', authRequired, (req, res, next) => {
  req.query.type = 'documents';
  upload.single('file')(req, res, next);
}, async (req, res) => {
  try {
    const articleId = Number(req.params.id);
    const pool = getPool();
    const [ex] = await pool.query('SELECT id, journal_id FROM articles WHERE id = ?', [articleId]);
    if (!ex.length) return res.status(404).json({ message: 'Article not found' });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const ext = path.extname(req.file.originalname || '').toLowerCase();
    const docType = DOC_TYPES[ext];
    if (!docType) return res.status(400).json({ message: 'Only PDF, DOC and DOCX documents are allowed' });
    const filePath = `/uploads/${path.basename(req.file.destination)}/${req.file.filename}`;
    await pool.query('DELETE FROM article_documents WHERE article_id = ? AND file_type = ?', [articleId, docType]);
    await pool.query(
      `INSERT INTO article_documents (article_id, journal_id, file_path, original_name, file_type, mime_type, size_bytes)
       VALUES (?,?,?,?,?,?,?)`,
      [articleId, ex[0].journal_id, filePath, req.file.originalname, docType, req.file.mimetype, req.file.size]
    );
    const docs = await syncArticleDocuments(pool, articleId, ex[0].journal_id);
    res.status(201).json({ message: `${docType.toUpperCase()} document saved`, documents: docs });
  } catch (err) {
    console.error('Upload article document error:', err);
    res.status(500).json({ message: 'Failed to upload document' });
  }
});

router.delete('/articles/:id/documents/:docId', authRequired, async (req, res) => {
  try {
    const pool = getPool();
    const [ex] = await pool.query('SELECT id, journal_id FROM articles WHERE id = ?', [Number(req.params.id)]);
    if (!ex.length) return res.status(404).json({ message: 'Article not found' });
    await pool.query('DELETE FROM article_documents WHERE id = ? AND article_id = ?', [Number(req.params.docId), ex[0].id]);
    const docs = await syncArticleDocuments(pool, ex[0].id, ex[0].journal_id);
    res.json({ message: 'Document removed', documents: docs });
  } catch (err) {
    console.error('Delete article document error:', err);
    res.status(500).json({ message: 'Failed to delete document' });
  }
});

router.get('/articles/:id/documents/:docId/download', async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT d.*, a.status AS article_status, j.status AS journal_status
       FROM article_documents d
       JOIN articles a ON a.id = d.article_id
       JOIN journals j ON j.id = d.journal_id
       WHERE d.id = ? AND d.article_id = ? LIMIT 1`,
      [Number(req.params.docId), Number(req.params.id)]
    );
    if (!rows.length) return res.status(404).json({ message: 'Document not found' });
    const doc = rows[0];
    if (doc.article_status !== 'published' || doc.journal_status !== 'active') {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) return res.status(403).json({ message: 'Document is not publicly available' });
    }
    // enforce download permission for public PDF downloads
    if (doc.file_type === 'pdf') {
      const [aRows] = await pool.query('SELECT download_allowed FROM articles WHERE id = ?', [doc.article_id]);
      const allowed = aRows[0] ? !!aRows[0].download_allowed : true;
      const authHeader = req.headers.authorization || '';
      if (!allowed && !authHeader.startsWith('Bearer ')) return res.status(403).json({ message: 'PDF download is disabled for this article' });
    }
    const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
    const abs = path.resolve(uploadsRoot, doc.file_path.replace(/^\/uploads\//, ''));
    if (!abs.startsWith(uploadsRoot)) return res.status(400).json({ message: 'Invalid file path' });
    const cleanName = (doc.original_name || `article.${doc.file_type}`).replace(/[^a-zA-Z0-9._-]/g, '_');
    res.download(abs, cleanName);
  } catch (err) {
    console.error('Download article document error:', err);
    res.status(500).json({ message: 'Failed to download document' });
  }
});

router.post('/articles', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.journal_id || !b.volume_id || !b.issue_id || !b.title) {
      return res.status(400).json({ message: 'Journal, volume, issue and article title are required' });
    }
    const authorsArr = Array.isArray(b.authors) ? b.authors : [];
    const authorNames = authorsArr.length
      ? authorsArr.map(a => (typeof a === 'string' ? a : a.name || '')).filter(Boolean).join(', ')
      : (b.author_names || '');
    if (!authorNames.trim()) return res.status(400).json({ message: 'At least one author name is required' });

    const dates = [b.received_date, b.revised_date, b.accepted_date, b.published_date].filter(Boolean);
    for (let i = 1; i < dates.length; i++) {
      if (new Date(dates[i]) < new Date(dates[i - 1])) return res.status(400).json({ message: 'Editorial dates must be in order: Received → Revised → Accepted → Published' });
    }

    const pool = getPool();
    const affiliations = authorsArr.length
      ? [...new Set(authorsArr.map(a => (typeof a === 'string' ? '' : a.affiliation || '')).filter(Boolean))].join('; ')
      : (b.author_affiliations || '');
    const corr = authorsArr.find(a => a && a.is_corresponding) || authorsArr[0] || {};
    const keywords = Array.isArray(b.keywords) ? b.keywords.filter(Boolean).join(', ') : (b.keywords || '');
    const pageRange = b.page_range || [b.starting_page, b.ending_page].filter(Boolean).join('-');

    const [r] = await pool.query(
      `INSERT INTO articles (
        journal_id, volume_id, issue_id, title, article_code, author_names, author_affiliations, abstract, keywords,
        doi, doi_url, received_date, revised_date, accepted_date, published_date, page_range, starting_page, ending_page,
        corresponding_author, affiliation, author_email, article_type, full_content, pdf_path, word_path, download_allowed, status, display_order
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [toInt(b.journal_id), toInt(b.volume_id), toInt(b.issue_id), b.title, b.article_code || '',
        authorNames, affiliations, b.abstract || '', keywords, b.doi || '', b.doi_url || '',
        b.received_date || null, b.revised_date || null, b.accepted_date || null, b.published_date || null,
        pageRange, b.starting_page || '', b.ending_page || '', corr.name || b.corresponding_author || '',
        corr.affiliation || b.affiliation || '', corr.email || b.author_email || '', b.article_type || 'Research Article',
        b.full_content || '', b.pdf_path || '', b.word_path || '',
        toBool(b.download_allowed, true) ? 1 : 0, b.status === 'draft' ? 'draft' : 'published', toInt(b.display_order, 0)]
    );

    const authors = authorsArr.length > 0
      ? authorsArr
      : authorNames.split(',').map((name) => ({ name: name.trim(), affiliation: affiliations }));
    await saveAuthors(pool, r.insertId, authors);
    const list = await getArticlesWithAuthors(pool, 'WHERE a.id = ?', [r.insertId]);
    res.status(201).json({ message: b.status === 'draft' ? 'Article saved as draft' : 'Article published', article: list[0] });
  } catch (err) {
    console.error('Create article error:', err);
    res.status(500).json({ message: 'Failed to create article' });
  }
});

router.put('/articles/:id', authRequired, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};
    const pool = getPool();
    const [ex] = await pool.query('SELECT * FROM articles WHERE id = ?', [id]);
    if (!ex.length) return res.status(404).json({ message: 'Article not found' });

    const authorsArr = Array.isArray(b.authors) ? b.authors : null;
    const authorNames = authorsArr
      ? authorsArr.map(a => (typeof a === 'string' ? a : a.name || '')).filter(Boolean).join(', ')
      : (b.author_names ?? ex[0].author_names);
    const affiliations = authorsArr
      ? [...new Set(authorsArr.map(a => (typeof a === 'string' ? '' : a.affiliation || '')).filter(Boolean))].join('; ')
      : (b.author_affiliations ?? ex[0].author_affiliations);
    const corr = authorsArr ? (authorsArr.find(a => a && a.is_corresponding) || authorsArr[0] || {}) : null;
    const keywords = b.keywords !== undefined ? (Array.isArray(b.keywords) ? b.keywords.filter(Boolean).join(', ') : b.keywords) : ex[0].keywords;

    const dates = [
      b.received_date !== undefined ? b.received_date : ex[0].received_date,
      b.revised_date !== undefined ? b.revised_date : ex[0].revised_date,
      b.accepted_date !== undefined ? b.accepted_date : ex[0].accepted_date,
      b.published_date !== undefined ? b.published_date : ex[0].published_date,
    ].filter(Boolean);
    for (let i = 1; i < dates.length; i++) {
      if (new Date(dates[i]) < new Date(dates[i - 1])) return res.status(400).json({ message: 'Editorial dates must be in order: Received → Revised → Accepted → Published' });
    }

    const pageRange = b.page_range ?? ([b.starting_page, b.ending_page].some(Boolean)
      ? [b.starting_page ?? ex[0].starting_page, b.ending_page ?? ex[0].ending_page].filter(Boolean).join('-')
      : ex[0].page_range);
    await pool.query(
      `UPDATE articles SET journal_id=?, volume_id=?, issue_id=?, title=?, article_code=?, author_names=?, author_affiliations=?,
       abstract=?, keywords=?, doi=?, doi_url=?, received_date=?, revised_date=?, accepted_date=?, published_date=?, page_range=?,
       starting_page=?, ending_page=?, corresponding_author=?, affiliation=?, author_email=?, article_type=?,
       full_content=?, pdf_path=?, word_path=?, download_allowed=?, status=?, display_order=? WHERE id=?`,
      [b.journal_id ? toInt(b.journal_id) : ex[0].journal_id, b.volume_id ? toInt(b.volume_id) : ex[0].volume_id,
        b.issue_id ? toInt(b.issue_id) : ex[0].issue_id, b.title ?? ex[0].title, b.article_code ?? ex[0].article_code,
        authorNames, affiliations, b.abstract ?? ex[0].abstract, keywords, b.doi ?? ex[0].doi, b.doi_url ?? ex[0].doi_url ?? '',
        b.received_date !== undefined ? (b.received_date || null) : ex[0].received_date,
        b.revised_date !== undefined ? (b.revised_date || null) : ex[0].revised_date,
        b.accepted_date !== undefined ? (b.accepted_date || null) : ex[0].accepted_date,
        b.published_date !== undefined ? (b.published_date || null) : ex[0].published_date,
        pageRange, b.starting_page ?? ex[0].starting_page ?? '', b.ending_page ?? ex[0].ending_page ?? '',
        corr ? (corr.name || '') : (b.corresponding_author ?? ex[0].corresponding_author ?? ''),
        corr ? (corr.affiliation || '') : (b.affiliation ?? ex[0].affiliation ?? ''),
        corr ? (corr.email || '') : (b.author_email ?? ex[0].author_email ?? ''),
        b.article_type ?? ex[0].article_type, b.full_content ?? ex[0].full_content ?? '',
        b.pdf_path ?? ex[0].pdf_path, b.word_path ?? ex[0].word_path,
        b.download_allowed !== undefined ? (toBool(b.download_allowed) ? 1 : 0) : ex[0].download_allowed,
        b.status ?? ex[0].status, b.display_order !== undefined ? toInt(b.display_order) : ex[0].display_order, id]
    );
    if (authorsArr) await saveAuthors(pool, id, authorsArr);
    const list = await getArticlesWithAuthors(pool, 'WHERE a.id = ?', [id]);
    res.json({ message: 'Article updated', article: list[0] });
  } catch (err) {
    console.error('Update article error:', err);
    res.status(500).json({ message: 'Failed to update article' });
  }
});

router.delete('/articles/:id', authRequired, async (req, res) => {
  try {
    await getPool().query('DELETE FROM articles WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Article deleted' });
  } catch (err) {
    console.error('Delete article error:', err);
    res.status(500).json({ message: 'Failed to delete article' });
  }
});

module.exports = router;
