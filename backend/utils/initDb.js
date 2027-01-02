const bcrypt = require('bcryptjs');
const { getConnectionWithoutDb, getPool } = require('../config/db');

const DB_NAME = process.env.DB_NAME || 's3prz_journal_platform';

async function initDb() {
  const conn = await getConnectionWithoutDb();
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`[db] Database ensured: ${DB_NAME}`);
  } finally {
    await conn.end();
  }

  const pool = getPool();

  const statements = [
    `CREATE TABLE IF NOT EXISTS admins (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'admin',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS website_settings (
      id INT PRIMARY KEY,
      settings_json JSON NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS page_sections (
      id INT AUTO_INCREMENT PRIMARY KEY,
      page_key VARCHAR(100) NOT NULL,
      section_key VARCHAR(100) NOT NULL,
      label VARCHAR(150) NOT NULL,
      heading VARCHAR(255) DEFAULT '',
      subheading TEXT,
      content LONGTEXT,
      html_content LONGTEXT,
      background_color VARCHAR(50) DEFAULT '',
      text_color VARCHAR(50) DEFAULT '',
      font_size INT DEFAULT 16,
      text_align VARCHAR(20) DEFAULT 'left',
      image VARCHAR(500) DEFAULT '',
      image_position VARCHAR(20) DEFAULT 'none',
      image_width INT DEFAULT 100,
      padding_top INT DEFAULT 64,
      padding_bottom INT DEFAULT 64,
      margin_top INT DEFAULT 0,
      margin_bottom INT DEFAULT 0,
      width VARCHAR(30) DEFAULT 'container',
      is_visible TINYINT(1) DEFAULT 1,
      sort_order INT DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_page_section (page_key, section_key)
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS journals (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(255) NOT NULL,
      short_name VARCHAR(100) DEFAULT '',
      slug VARCHAR(180) NOT NULL UNIQUE,
      issn_print VARCHAR(50) DEFAULT '',
      issn_online VARCHAR(50) DEFAULT '',
      cover_image VARCHAR(500) DEFAULT '',
      logo_image VARCHAR(500) DEFAULT '',
      started_year VARCHAR(10) DEFAULT '',
      publication_frequency VARCHAR(100) DEFAULT '',
      publication_format VARCHAR(100) DEFAULT '',
      publication_language VARCHAR(100) DEFAULT 'English',
      subject_area VARCHAR(255) DEFAULT '',
      review_process VARCHAR(150) DEFAULT '',
      open_access_status TINYINT(1) DEFAULT 1,
      publisher_name VARCHAR(255) DEFAULT '',
      contact_email VARCHAR(190) DEFAULT '',
      short_description TEXT,
      about_journal LONGTEXT,
      aims_scope LONGTEXT,
      status ENUM('active','inactive') DEFAULT 'active',
      meta_title VARCHAR(255) DEFAULT '',
      meta_description TEXT,
      display_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS journal_pages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      page_key VARCHAR(100) NOT NULL,
      title VARCHAR(255) NOT NULL,
      content LONGTEXT,
      meta_title VARCHAR(255) DEFAULT '',
      meta_description TEXT,
      is_published TINYINT(1) DEFAULT 1,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_journal_page (journal_id, page_key),
      CONSTRAINT fk_journal_pages_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS journal_menus (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      label VARCHAR(150) NOT NULL,
      page_key VARCHAR(100) DEFAULT '',
      parent_id INT NULL,
      sort_order INT DEFAULT 0,
      is_visible TINYINT(1) DEFAULT 1,
      link_url VARCHAR(500) DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_journal_menus_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
      CONSTRAINT fk_journal_menus_parent FOREIGN KEY (parent_id) REFERENCES journal_menus(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS editorial_board (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      full_name VARCHAR(200) NOT NULL,
      designation VARCHAR(200) DEFAULT '',
      qualification VARCHAR(255) DEFAULT '',
      affiliation VARCHAR(255) DEFAULT '',
      country VARCHAR(120) DEFAULT '',
      specialization VARCHAR(255) DEFAULT '',
      email VARCHAR(190) DEFAULT '',
      profile_photo VARCHAR(500) DEFAULT '',
      bio TEXT,
      editor_type VARCHAR(100) DEFAULT 'Editorial Board Member',
      display_order INT DEFAULT 0,
      is_active TINYINT(1) DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_editorial_board_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS volumes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      volume_number VARCHAR(50) NOT NULL,
      year INT NOT NULL,
      title VARCHAR(255) DEFAULT '',
      description TEXT,
      cover_image VARCHAR(500) DEFAULT '',
      status ENUM('draft','published') DEFAULT 'published',
      display_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_volumes_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS issues (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      volume_id INT NOT NULL,
      issue_number VARCHAR(50) NOT NULL,
      title VARCHAR(255) DEFAULT '',
      publication_date DATE NULL,
      month VARCHAR(30) DEFAULT '',
      year INT NULL,
      is_special TINYINT(1) DEFAULT 0,
      description TEXT,
      cover_image VARCHAR(500) DEFAULT '',
      status ENUM('draft','published') DEFAULT 'published',
      display_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_issues_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
      CONSTRAINT fk_issues_volume FOREIGN KEY (volume_id) REFERENCES volumes(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS articles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      volume_id INT NOT NULL,
      issue_id INT NOT NULL,
      title VARCHAR(500) NOT NULL,
      article_code VARCHAR(100) DEFAULT '',
      author_names TEXT,
      author_affiliations TEXT,
      abstract LONGTEXT,
      keywords TEXT,
      doi VARCHAR(255) DEFAULT '',
      received_date DATE NULL,
      accepted_date DATE NULL,
      published_date DATE NULL,
      page_range VARCHAR(50) DEFAULT '',
      article_type VARCHAR(100) DEFAULT 'Research Article',
      pdf_path VARCHAR(500) DEFAULT '',
      download_allowed TINYINT(1) DEFAULT 1,
      status ENUM('draft','published') DEFAULT 'published',
      display_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_articles_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
      CONSTRAINT fk_articles_volume FOREIGN KEY (volume_id) REFERENCES volumes(id) ON DELETE CASCADE,
      CONSTRAINT fk_articles_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS article_authors (
      id INT AUTO_INCREMENT PRIMARY KEY,
      article_id INT NOT NULL,
      author_name VARCHAR(255) NOT NULL,
      affiliation VARCHAR(500) DEFAULT '',
      is_corresponding TINYINT(1) DEFAULT 0,
      sort_order INT DEFAULT 0,
      CONSTRAINT fk_article_authors_article FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS submissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      reference_number VARCHAR(60) NOT NULL UNIQUE,
      journal_id INT NOT NULL,
      article_title VARCHAR(500) NOT NULL,
      author_name VARCHAR(200) NOT NULL,
      email VARCHAR(190) NOT NULL,
      phone VARCHAR(60) DEFAULT '',
      country VARCHAR(120) DEFAULT '',
      affiliation VARCHAR(255) DEFAULT '',
      abstract LONGTEXT,
      keywords TEXT,
      manuscript_path VARCHAR(500) DEFAULT '',
      cover_letter TEXT,
      declaration TINYINT(1) DEFAULT 0,
      status VARCHAR(50) DEFAULT 'Pending',
      editorial_comments TEXT,
      assigned_editor VARCHAR(200) DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_submissions_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS submission_files (
      id INT AUTO_INCREMENT PRIMARY KEY,
      submission_id INT NOT NULL,
      file_path VARCHAR(500) NOT NULL,
      file_type VARCHAR(100) DEFAULT '',
      original_name VARCHAR(255) DEFAULT '',
      uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_submission_files_submission FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS editor_applications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(30) DEFAULT '',
      full_name VARCHAR(200) NOT NULL,
      email VARCHAR(190) NOT NULL,
      phone VARCHAR(60) DEFAULT '',
      country VARCHAR(120) DEFAULT '',
      journal_id INT NULL,
      affiliation VARCHAR(255) DEFAULT '',
      specialization VARCHAR(255) DEFAULT '',
      qualification VARCHAR(255) DEFAULT '',
      cv_path VARCHAR(500) DEFAULT '',
      status VARCHAR(50) DEFAULT 'Pending',
      admin_notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_editor_applications_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE SET NULL
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS media (
      id INT AUTO_INCREMENT PRIMARY KEY,
      file_name VARCHAR(255) NOT NULL,
      original_name VARCHAR(255) DEFAULT '',
      file_path VARCHAR(500) NOT NULL,
      file_type VARCHAR(100) DEFAULT '',
      mime_type VARCHAR(150) DEFAULT '',
      size_bytes BIGINT DEFAULT 0,
      alt_text VARCHAR(255) DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS contact_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      email VARCHAR(190) NOT NULL,
      subject VARCHAR(255) DEFAULT '',
      message TEXT NOT NULL,
      status VARCHAR(50) DEFAULT 'New',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS activity_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_id INT NULL,
      action VARCHAR(255) NOT NULL,
      entity_type VARCHAR(100) DEFAULT '',
      entity_id INT NULL,
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_activity_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
    ) ENGINE=InnoDB`
  ];

  for (const sql of statements) {
    await pool.query(sql);
  }

  // Additive schema extensions (non-destructive: never modifies or drops existing data)
  const extraTables = [
    `CREATE TABLE IF NOT EXISTS journal_settings (
      journal_id INT NOT NULL PRIMARY KEY,
      website_status ENUM('active','inactive') DEFAULT 'active',
      publication_status ENUM('active','inactive') DEFAULT 'active',
      homepage_intro LONGTEXT,
      journal_info LONGTEXT,
      additional_content LONGTEXT,
      announcement TEXT,
      announcement_active TINYINT(1) DEFAULT 0,
      seo_title VARCHAR(255) DEFAULT '',
      seo_description TEXT,
      settings_json JSON NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_journal_settings_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS article_documents (
      id INT AUTO_INCREMENT PRIMARY KEY,
      article_id INT NOT NULL,
      journal_id INT NOT NULL,
      file_path VARCHAR(500) NOT NULL,
      original_name VARCHAR(255) DEFAULT '',
      file_type ENUM('pdf','doc','docx') NOT NULL,
      mime_type VARCHAR(150) DEFAULT '',
      size_bytes BIGINT DEFAULT 0,
      uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_article_docs_article FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
      CONSTRAINT fk_article_docs_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS reviewers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      full_name VARCHAR(200) NOT NULL,
      email VARCHAR(190) NOT NULL,
      affiliation VARCHAR(255) DEFAULT '',
      expertise TEXT,
      status ENUM('active','inactive') DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_reviewers_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS review_assignments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NOT NULL,
      submission_id INT NOT NULL,
      reviewer_id INT NOT NULL,
      assignment_date DATE NULL,
      review_deadline DATE NULL,
      review_status VARCHAR(50) DEFAULT 'Assigned',
      review_comments TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_review_assign_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
      CONSTRAINT fk_review_assign_submission FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
      CONSTRAINT fk_review_assign_reviewer FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,

    `CREATE TABLE IF NOT EXISTS journal_announcements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      journal_id INT NULL,
      title VARCHAR(255) NOT NULL,
      content LONGTEXT,
      is_active TINYINT(1) DEFAULT 1,
      published_at DATE NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_announcements_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`,
  ];
  for (const sql of extraTables) {
    await pool.query(sql);
  }

  const [dbRow] = await pool.query('SELECT DATABASE() AS db');
  const schema = dbRow[0].db;
  const addColumn = async (table, column, ddl) => {
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = ? AND table_name = ? AND column_name = ?',
      [schema, table, column]
    );
    if (!rows[0].n) await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${ddl}`);
  };
  const columnAdditions = [
    ['journals', 'website_status', "ENUM('active','inactive') DEFAULT 'active'"],
    ['journals', 'publication_status', "ENUM('active','inactive') DEFAULT 'active'"],
    ['journals', 'homepage_intro', 'LONGTEXT'],
    ['journals', 'journal_info', 'LONGTEXT'],
    ['journals', 'additional_content', 'LONGTEXT'],
    ['journals', 'enabled', 'TINYINT(1) DEFAULT 1'],
    ['journal_menus', 'slug', "VARCHAR(180) DEFAULT ''"],
    ['journal_menus', 'menu_type', "ENUM('page','link') DEFAULT 'page'"],
    ['journal_menus', 'status', "ENUM('published','draft') DEFAULT 'published'"],
    ['journal_menus', 'page_title', "VARCHAR(255) DEFAULT ''"],
    ['journal_menus', 'page_heading', "VARCHAR(255) DEFAULT ''"],
    ['journal_menus', 'page_description', 'TEXT'],
    ['journal_menus', 'page_content', 'LONGTEXT'],
    ['journal_menus', 'seo_title', "VARCHAR(255) DEFAULT ''"],
    ['journal_menus', 'seo_description', 'TEXT'],
    ['journal_menus', 'show_in_sidebar', 'TINYINT(1) DEFAULT 1'],
    ['journal_menus', 'image', "VARCHAR(500) DEFAULT ''"],
    ['journal_pages', 'page_heading', "VARCHAR(255) DEFAULT ''"],
    ['journal_pages', 'page_description', 'TEXT'],
    ['journal_pages', 'image', "VARCHAR(500) DEFAULT ''"],
    ['issues', 'issue_period', "VARCHAR(100) DEFAULT ''"],
    ['articles', 'starting_page', "VARCHAR(20) DEFAULT ''"],
    ['articles', 'ending_page', "VARCHAR(20) DEFAULT ''"],
    ['articles', 'corresponding_author', "VARCHAR(255) DEFAULT ''"],
    ['articles', 'affiliation', "VARCHAR(500) DEFAULT ''"],
    ['articles', 'author_email', "VARCHAR(190) DEFAULT ''"],
    ['articles', 'word_path', "VARCHAR(500) DEFAULT ''"],
    ['articles', 'doi_url', "VARCHAR(500) DEFAULT ''"],
    ['articles', 'revised_date', "DATE NULL"],
    ['articles', 'full_content', "LONGTEXT"],
    ['article_authors', 'email', "VARCHAR(190) DEFAULT ''"],
    ['contact_messages', 'journal_id', 'INT NULL'],
  ];
  for (const [table, column, ddl] of columnAdditions) {
    await addColumn(table, column, ddl);
  }

  // Ensure existing journals have their per-journal settings & defaults (idempotent)
  const { initializeJournal } = require('./journalInit');
  const [allJournals] = await pool.query('SELECT * FROM journals ORDER BY id ASC');
  for (const j of allJournals) {
    await initializeJournal(pool, j.id, j);
  }

  // Ensure default admin
  const [admins] = await pool.query('SELECT id FROM admins LIMIT 1');
  if (admins.length === 0) {
    const email = process.env.ADMIN_DEFAULT_EMAIL || 'admin@s3prz.com';
    const password = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@123';
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Super Admin', email, hash, 'superadmin']
    );
    console.log(`[db] Default admin created: ${email}`);
  }

  // Ensure default settings
  const [settingsRows] = await pool.query('SELECT id FROM website_settings WHERE id = 1');
  if (settingsRows.length === 0) {
    const defaultSettings = getDefaultSettings();
    await pool.query('INSERT INTO website_settings (id, settings_json) VALUES (1, ?)', [JSON.stringify(defaultSettings)]);
    console.log('[db] Default website settings created');
  }

  // Ensure default page sections
  const [sections] = await pool.query('SELECT id FROM page_sections LIMIT 1');
  if (sections.length === 0) {
    const defaults = [
      ['home', 'hero', 'Hero Section', 'Empowering Research. Elevating Knowledge.', 'S3-PRZ Publications is a professional academic publishing platform dedicated to disseminating high-quality, peer-reviewed research across diverse disciplines.', '', '', '#0a6b5b', '#ffffff', 18, 'left', '', 'background', 100, 90, 90, 0, 0, 'container', 1, 1],
      ['home', 'journals', 'Our Journals', 'Our Journals', 'Explore our peer-reviewed open-access journals.', '', '', '#f8fafc', '#1f2937', 16, 'center', '', 'none', 100, 64, 64, 0, 0, 'container', 1, 2],
      ['home', 'about', 'About Publisher', 'About S3-PRZ Publications', 'Committed to academic excellence and ethical scholarly publishing.', '', '', '#ffffff', '#1f2937', 16, 'left', '', 'none', 100, 64, 64, 0, 0, 'container', 1, 3],
      ['home', 'publish', 'Publish With Us', 'Publish With Us', 'Share your research with a global audience through our peer-reviewed journals.', '', '', '#f1f7f5', '#1f2937', 16, 'center', '', 'none', 100, 64, 64, 0, 0, 'container', 1, 4],
      ['home', 'join', 'Join as an Editor', 'Join as an Editor', 'Become part of our editorial community and help shape the future of academic publishing in your field.', '', '', '#ffffff', '#1f2937', 16, 'center', '', 'none', 100, 64, 64, 0, 0, 'container', 1, 5],
      ['home', 'contact', 'Contact Section', 'Contact Us', 'Have questions? Reach out to our editorial office.', '', '', '#f8fafc', '#1f2937', 16, 'left', '', 'none', 100, 64, 64, 0, 0, 'container', 1, 6],
    ];
    for (const d of defaults) {
      await pool.query(
        `INSERT INTO page_sections (page_key, section_key, label, heading, subheading, content, html_content,
          background_color, text_color, font_size, text_align, image, image_position, image_width,
          padding_top, padding_bottom, margin_top, margin_bottom, width, is_visible, sort_order)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        d
      );
    }
    console.log('[db] Default page sections created');
  }

  // Ensure a sample journal exists so the site is not empty
  const [journals] = await pool.query('SELECT id FROM journals LIMIT 1');
  if (journals.length === 0) {
    await seedSampleJournal(pool);
  }

  await ensurePerformanceIndexes(pool);

  console.log('[db] Schema initialization complete');
}

const PERFORMANCE_INDEXES = [
  { table: 'journals', name: 'idx_journals_status_order', cols: '(`status`, `display_order`)' },
  { table: 'volumes', name: 'idx_volumes_journal_year', cols: '(`journal_id`, `year`)' },
  { table: 'issues', name: 'idx_issues_journal_volume', cols: '(`journal_id`, `volume_id`)' },
  { table: 'issues', name: 'idx_issues_volume', cols: '(`volume_id`)' },
  { table: 'articles', name: 'idx_articles_journal_issue_status', cols: '(`journal_id`, `issue_id`, `status`)' },
  { table: 'articles', name: 'idx_articles_issue', cols: '(`issue_id`)' },
  { table: 'article_authors', name: 'idx_article_authors_article', cols: '(`article_id`, `sort_order`)' },
  { table: 'article_documents', name: 'idx_article_documents_article', cols: '(`article_id`)' },
  { table: 'editorial_board', name: 'idx_editorial_board_journal_active', cols: '(`journal_id`, `is_active`, `display_order`)' },
  { table: 'journal_menus', name: 'idx_journal_menus_journal_visible', cols: '(`journal_id`, `is_visible`, `status`, `sort_order`)' },
  { table: 'submissions', name: 'idx_submissions_journal_status', cols: '(`journal_id`, `status`, `id`)' },
  { table: 'contact_messages', name: 'idx_contact_messages_status', cols: '(`status`, `id`)' },
  { table: 'editor_applications', name: 'idx_editor_applications_status', cols: '(`status`, `id`)' },
];

// Read-only inspection: reports exact-name matches, column-equivalent existing indexes
// (e.g. FK-created indexes), and genuinely missing indexes. Never executes DDL.
async function inspectPerformanceIndexes(pool) {
  const tables = [...new Set(PERFORMANCE_INDEXES.map((i) => i.table))];
  const placeholders = tables.map(() => '?').join(',');
  const [rows] = await pool.query(
    `SELECT table_name, index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns
     FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name IN (${placeholders})
     GROUP BY table_name, index_name`,
    tables
  );
  const byTable = {};
  for (const r of rows) {
    if (!byTable[r.table_name]) byTable[r.table_name] = [];
    byTable[r.table_name].push({ name: r.index_name, columns: String(r.columns || '').toLowerCase() });
  }
  return PERFORMANCE_INDEXES.map((idx) => {
    const expected = idx.cols.replace(/[()`\s]/g, '').toLowerCase();
    const existing = byTable[idx.table] || [];
    const byName = existing.find((e) => e.name === idx.name);
    const equivalent = existing.find((e) => e.columns === expected);
    return {
      ...idx,
      status: byName ? 'exists' : (equivalent ? `equivalent:${equivalent.name}` : 'missing'),
    };
  });
}

async function ensurePerformanceIndexes(pool) {
  // Opt-in only. Default false: no CREATE INDEX (or extra startup query) in normal startup.
  if (String(process.env.ENABLE_PERFORMANCE_INDEX_MIGRATION || 'false').toLowerCase() !== 'true') {
    return;
  }
  // Explicitly enabled: inspect first, skip existing and column-equivalent indexes to prevent duplicates.
  const plan = await inspectPerformanceIndexes(pool);
  for (const idx of plan) {
    if (idx.status === 'exists') continue;
    if (idx.status.startsWith('equivalent:')) {
      console.log(`[db] Skipped ${idx.table}.${idx.name} (equivalent index ${idx.status.slice(11)} already exists)`);
      continue;
    }
    try {
      await pool.query(`CREATE INDEX \`${idx.name}\` ON \`${idx.table}\` ${idx.cols}`);
      console.log(`[db] Added index ${idx.name} on ${idx.table}`);
    } catch (err) {
      // Non-fatal: keep startup compatible on restricted/managed DBs.
      console.warn(`[db] Index creation skipped (${idx.table}.${idx.name}): ${err.message}`);
    }
  }
}

function getDefaultSettings() {
  return {
    siteName: 'S3-PRZ Publications',
    tagline: 'Advancing Knowledge Through Quality Research Publishing',
    logo: '',
    favicon: '',
    topBar: {
      email: 'editor@s3przpublications.com',
      phone: '+91-00000-00000',
    },
    nav: {
      backgroundColor: '#ffffff',
      textColor: '#1f2937',
      height: 72,
    },
    theme: {
      primaryColor: '#0a6b5b',
      secondaryColor: '#f4a261',
      backgroundColor: '#ffffff',
      textColor: '#1f2937',
      fontFamily: 'Inter, Arial, sans-serif',
      baseFontSize: 16,
      containerWidth: 1200,
      sectionSpacing: 64,
      borderRadius: 10,
    },
    hero: {
      title: 'Empowering Research. Elevating Knowledge.',
      subtitle: 'S3-PRZ Publications is a professional academic publishing platform dedicated to disseminating high-quality, peer-reviewed research across diverse disciplines.',
      backgroundImage: '',
      backgroundColor: '#0a6b5b',
      textColor: '#ffffff',
      primaryButtonText: 'Explore Journals',
      primaryButtonLink: '/journals',
      secondaryButtonText: 'Submit Research',
      secondaryButtonLink: '/submission',
      overlayOpacity: 0.55,
    },
    about: {
      heading: 'About S3-PRZ Publications',
      intro: 'We are committed to fostering academic excellence by providing a trusted platform for researchers, scholars, and practitioners worldwide.',
      cards: [
        { title: 'Who We Are', text: 'A dedicated academic publisher supporting quality research dissemination with integrity and transparency.' },
        { title: 'Publishing Ethics', text: 'We follow rigorous peer-review and ethical publishing practices to maintain scholarly standards.' },
        { title: 'Our Mission', text: 'To empower researchers globally by providing accessible, credible, and impactful publication avenues.' },
        { title: 'For Authors', text: 'We offer a supportive submission process, clear guidelines, and timely publication for authors.' },
      ],
    },
    publishWithUs: {
      heading: 'Publish With Us',
      subheading: 'Share your research with a global audience through our peer-reviewed journals.',
      ctaText: 'Submit Manuscript',
      ctaLink: '/submission',
      features: [
        { title: 'Rigorous Peer Review', text: 'Every submission undergoes a thorough double-blind peer review process.' },
        { title: 'Global Visibility', text: 'Open access publishing ensures your work reaches researchers worldwide.' },
        { title: 'Fast Publication', text: 'Streamlined editorial workflow for timely review and publication decisions.' },
      ],
    },
    joinEditor: {
      heading: 'Join as an Editor',
      text: 'Become part of our editorial community and help shape the future of academic publishing in your field.',
      buttonText: 'Apply Now',
      buttonLink: '/join-editor',
      image: '',
    },
    contact: {
      heading: 'Contact Us',
      intro: 'Have questions? Reach out to our editorial office.',
      email: 'director@s3przreserach.com',
      emails: ['director@s3przreserach.com'],
      phone: '+91 96298 68306',
      phones: ['+91 96298 68306', '+91 95005 80005', '+91 95977 97821'],
      address: 'S3 PRZ Research Services\nNo. 109, Vakkil New Street, Opposite Simmakkal Bus Stop, Second Floor, North Marret Street, Madurai - 625001.',
      mapEmbed: '',
    },
    footer: {
      aboutText: 'S3-PRZ Publications is dedicated to advancing scholarly communication through quality open-access journals.',
      copyright: '© 2026 S3-PRZ Publications. All rights reserved.',
      backgroundColor: '#0f2f2a',
      textColor: '#e5f4f1',
      links: {
        journals: [{ label: 'Browse Journals', url: '/journals' }],
        authors: [
          { label: 'Submit Manuscript', url: '/submission' },
          { label: 'Author Guidelines', url: '/journals' },
        ],
      },
      social: {
        facebook: '',
        twitter: '',
        linkedin: '',
        instagram: '',
      },
    },
    seo: {
      defaultMetaTitle: 'S3-PRZ Publications | Academic Journal Publishing',
      defaultMetaDescription: 'S3-PRZ Publications publishes peer-reviewed open access academic journals across diverse research disciplines.',
    },
  };
}

async function seedSampleJournal(pool) {
  const [result] = await pool.query(
    `INSERT INTO journals (
      full_name, short_name, slug, issn_print, issn_online, started_year,
      publication_frequency, publication_format, publication_language, subject_area,
      review_process, open_access_status, publisher_name, contact_email,
      short_description, about_journal, aims_scope, status, meta_title, meta_description, display_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, 1)`,
    [
      'International Journal of Computer Technology and Management',
      'IJCTM',
      'ijctm',
      'XXXX-XXXX',
      'YYYY-YYYY',
      '2024',
      'Bi-Monthly',
      'Online',
      'English',
      'Computer Science, Information Technology, Management',
      'Double-blind peer review',
      1,
      'S3-PRZ Publications',
      'editor@s3przpublications.com',
      'A peer-reviewed open access journal publishing original research in computer technology and management.',
      '<h2>About the Journal</h2><p>The International Journal of Computer Technology and Management (IJCTM) is a peer-reviewed, open-access journal published by S3-PRZ Publications. The journal provides a platform for researchers, academicians, and professionals to publish high-quality original research and review articles.</p>',
      '<h2>Aims and Scope</h2><p>IJCTM aims to publish innovative research in the fields of computer science, information technology, and management. The journal welcomes original research articles, review papers, and case studies covering, but not limited to:</p><ul><li>Artificial Intelligence and Machine Learning</li><li>Software Engineering</li><li>Data Science and Big Data Analytics</li><li>Cloud Computing and IoT</li><li>Information Systems and Management</li><li>Cyber Security</li></ul>',
      'IJCTM | International Journal of Computer Technology and Management',
      'IJCTM publishes peer-reviewed research in computer technology and management.'
    ]
  );

  const journalId = result.insertId;
  const pageEntries = [
    ['home', 'Journal Home', '<h2>Welcome to IJCTM</h2><p>The International Journal of Computer Technology and Management (IJCTM) invites original research papers, review articles, and case studies for publication. Our journal is committed to rapid peer review and wide dissemination of quality research.</p>'],
    ['aims-scope', 'Aims and Scope', '<h2>Aims and Scope</h2><p>IJCTM aims to publish innovative research in the fields of computer science, information technology, and management.</p><ul><li>Artificial Intelligence and Machine Learning</li><li>Software Engineering</li><li>Data Science and Big Data Analytics</li><li>Cloud Computing and IoT</li><li>Information Systems and Management</li><li>Cyber Security</li></ul>'],
    ['author-guidelines', 'Author Guidelines', '<h2>Author Guidelines</h2><p>Authors are requested to follow these guidelines before submitting a manuscript.</p><h3>Manuscript Preparation</h3><ul><li>Submit original, unpublished work.</li><li>Use clear and concise English.</li><li>Include title, abstract, keywords, main text, and references.</li><li>Follow ethical research and citation practices.</li></ul>'],
    ['reviewer-guidelines', 'Reviewer Guidelines', '<h2>Reviewer Guidelines</h2><p>Reviewers are expected to provide objective, constructive, and timely feedback. All manuscripts must be treated as confidential documents.</p>'],
    ['editor-guidelines', 'Editor Guidelines', '<h2>Editor Guidelines</h2><p>Editors shall ensure a fair, transparent peer-review process and make decisions based on scholarly merit and ethical standards.</p>'],
    ['publication-ethics', 'Publication Ethics', '<h2>Publication Ethics</h2><p>S3-PRZ Publications adheres to strict publication ethics. Plagiarism, data fabrication, duplicate submission, and unethical research practices are not tolerated.</p>'],
    ['open-access-policy', 'Open Access Policy', '<h2>Open Access Policy</h2><p>This journal provides immediate open access to its content on the principle that making research freely available to the public supports a greater global exchange of knowledge.</p>'],
    ['plagiarism-policy', 'Plagiarism Policy', '<h2>Plagiarism Policy</h2><p>All submissions are screened for plagiarism. Manuscripts with significant overlap or unethical copying will be rejected or returned to the authors.</p>'],
    ['apc', 'Article Processing Charges (APC)', '<h2>Article Processing Charges</h2><p>For information about article processing charges, please contact the editorial office at editor@s3przpublications.com.</p>'],
    ['indexing', 'Indexing', '<h2>Indexing</h2><p>Indexing information will be updated as the journal is indexed in recognized databases.</p>'],
    ['contact', 'Contact', '<h2>Contact Us</h2><p>For queries related to this journal, please email: <strong>editor@s3przpublications.com</strong></p>'],
  ];

  for (const [key, title, content] of pageEntries) {
    await pool.query(
      'INSERT INTO journal_pages (journal_id, page_key, title, content, is_published) VALUES (?, ?, ?, ?, 1)',
      [journalId, key, title, content]
    );
  }

  // Default menu
  const menu = [
    { label: 'Journal Home', page_key: 'home', parent: null, order: 1 },
    { label: 'Aims and Scope', page_key: 'aims-scope', parent: null, order: 2 },
    { label: 'Editorial Board', page_key: 'editorial-board', parent: null, order: 3 },
    { label: 'Submit Article', page_key: 'submit-article', parent: null, order: 4 },
    { label: 'Archives', page_key: 'archives', parent: null, order: 5 },
    { label: 'Join as Editor', page_key: 'join-editor', parent: null, order: 6 },
    { label: 'Guidelines', page_key: '', parent: null, order: 7, dropdown: true },
    { label: 'Author Guidelines', page_key: 'author-guidelines', parent: 'Guidelines', order: 1 },
    { label: 'Reviewer Guidelines', page_key: 'reviewer-guidelines', parent: 'Guidelines', order: 2 },
    { label: 'Editor Guidelines', page_key: 'editor-guidelines', parent: 'Guidelines', order: 3 },
    { label: 'Policies', page_key: '', parent: null, order: 8, dropdown: true },
    { label: 'Publication Ethics', page_key: 'publication-ethics', parent: 'Policies', order: 1 },
    { label: 'Open Access Policy', page_key: 'open-access-policy', parent: 'Policies', order: 2 },
    { label: 'Plagiarism Policy', page_key: 'plagiarism-policy', parent: 'Policies', order: 3 },
    { label: 'Article Processing Charges (APC)', page_key: 'apc', parent: null, order: 9 },
    { label: 'Indexing', page_key: 'indexing', parent: null, order: 10 },
    { label: 'Contact', page_key: 'contact', parent: null, order: 11 },
  ];

  const parentIds = {};
  for (const item of menu) {
    if (item.parent === null) {
      const [res] = await pool.query(
        'INSERT INTO journal_menus (journal_id, label, page_key, parent_id, sort_order, is_visible) VALUES (?, ?, ?, NULL, ?, 1)',
        [journalId, item.label, item.page_key || '', item.order]
      );
      parentIds[item.label] = res.insertId;
    }
  }
  for (const item of menu) {
    if (item.parent !== null) {
      await pool.query(
        'INSERT INTO journal_menus (journal_id, label, page_key, parent_id, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, 1)',
        [journalId, item.label, item.page_key || '', parentIds[item.parent] || null, item.order]
      );
    }
  }

  console.log('[db] Sample journal seeded (IJCTM)');
}

module.exports = { initDb, getDefaultSettings, inspectPerformanceIndexes, PERFORMANCE_INDEXES };
