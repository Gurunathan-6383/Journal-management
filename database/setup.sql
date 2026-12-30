-- S3-PRZ Journal Publishing Platform — MySQL schema
-- The backend also creates the database and tables automatically on start (node server.js).
-- Use this script only if you prefer to initialize the schema manually via phpMyAdmin / MySQL CLI.

CREATE DATABASE IF NOT EXISTS `s3prz_journal_platform` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `s3prz_journal_platform`;

CREATE TABLE IF NOT EXISTS admins (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'admin',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS website_settings (
      id INT PRIMARY KEY,
      settings_json JSON NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS page_sections (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS journals (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS journal_pages (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS journal_menus (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS editorial_board (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS volumes (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS issues (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS articles (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS article_authors (
      id INT AUTO_INCREMENT PRIMARY KEY,
      article_id INT NOT NULL,
      author_name VARCHAR(255) NOT NULL,
      affiliation VARCHAR(500) DEFAULT '',
      is_corresponding TINYINT(1) DEFAULT 0,
      sort_order INT DEFAULT 0,
      CONSTRAINT fk_article_authors_article FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS submissions (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS submission_files (
      id INT AUTO_INCREMENT PRIMARY KEY,
      submission_id INT NOT NULL,
      file_path VARCHAR(500) NOT NULL,
      file_type VARCHAR(100) DEFAULT '',
      original_name VARCHAR(255) DEFAULT '',
      uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_submission_files_submission FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS editor_applications (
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
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS media (
      id INT AUTO_INCREMENT PRIMARY KEY,
      file_name VARCHAR(255) NOT NULL,
      original_name VARCHAR(255) DEFAULT '',
      file_path VARCHAR(500) NOT NULL,
      file_type VARCHAR(100) DEFAULT '',
      mime_type VARCHAR(150) DEFAULT '',
      size_bytes BIGINT DEFAULT 0,
      alt_text VARCHAR(255) DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      email VARCHAR(190) NOT NULL,
      subject VARCHAR(255) DEFAULT '',
      message TEXT NOT NULL,
      status VARCHAR(50) DEFAULT 'New',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activity_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_id INT NULL,
      action VARCHAR(255) NOT NULL,
      entity_type VARCHAR(100) DEFAULT '',
      entity_id INT NULL,
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_activity_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
    ) ENGINE=InnoDB;
