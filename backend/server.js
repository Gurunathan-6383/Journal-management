require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const compression = require('compression');

const { initDb } = require('./utils/initDb');
const { authRequired } = require('./middleware/auth');
const { upload } = require('./middleware/upload');
const { getPool } = require('./config/db');

const app = express();
const PORT = Number(process.env.PORT || 5000);

const allowedOrigins = [
  'https://journal-management-g5il.vercel.app',
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, true); // preserve compatibility
  },
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Lightweight API timing + safe cache policy for public GET responses.
app.use('/api', (req, res, next) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    if (ms >= 250) {
      console.log(`[perf] ${req.method} ${req.originalUrl} -> ${res.statusCode} ${ms.toFixed(1)}ms`);
    }
  });
  res.vary('Authorization');
  if (req.method === 'GET') {
    const hasAuth = !!req.headers.authorization;
    const isAuthRoute = req.path.startsWith('/auth');
    if (hasAuth || isAuthRoute) {
      res.set('Cache-Control', 'no-store, private');
    } else {
      // Public read endpoints: short cache to reduce repeat fetches / Render-TiDB latency.
      res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    }
  } else {
    res.set('Cache-Control', 'no-store');
  }
  next();
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: '7d',
  etag: true,
  immutable: false,
}));

// Generic admin upload endpoint used by forms (query ?type=images|covers|profiles|documents|manuscripts|cvs)
app.post('/api/upload', authRequired, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const filePath = `/uploads/${path.basename(req.file.destination)}/${req.file.filename}`;
    res.status(201).json({
      message: 'File uploaded',
      file_path: filePath,
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
    });
  });
});

// Public file upload for submission / editor application forms
app.post('/api/public-upload', (req, res) => {
  const allowedTypes = ['manuscripts', 'cvs'];
  const type = allowedTypes.includes(req.query.type) ? req.query.type : 'manuscripts';
  req.query.type = type;
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const filePath = `/uploads/${path.basename(req.file.destination)}/${req.file.filename}`;
    res.status(201).json({ file_path: filePath, original_name: req.file.originalname, mime_type: req.file.mimetype });
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await getPool().query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/journals', require('./routes/journals'));
app.use('/api/pages', require('./routes/pages'));
app.use('/api/menus', require('./routes/menus'));
app.use('/api/archives', require('./routes/archives'));
app.use('/api/editorial-board', require('./routes/editorialBoard'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/editor-applications', require('./routes/editorApplications'));
app.use('/api/media', require('./routes/media'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/sections', require('./routes/sections'));
app.use('/api/reviewers', require('./routes/reviewers'));
app.use('/api/review-assignments', require('./routes/reviewAssignments'));
app.use('/api/announcements', require('./routes/announcements'));

// Serve built frontend if available
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

async function start() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`[server] S3-PRZ backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

start();
