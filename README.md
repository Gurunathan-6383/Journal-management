# S3-PRZ Journal Publishing Platform with Advanced Admin CMS

A full-stack, journal-only academic publishing platform with multiple independent journals, dynamic public pages, archive management (Volume → Issue → Article), rich content editing, article submissions, editor applications, media library, and full website appearance customization.

> **Journal-only platform** — no Books, Book Chapters, or Book Submission modules are included.

---

## 1. Requirements

- **Node.js** 18+ (Node 20 LTS recommended)
- **MySQL** via **XAMPP** (MariaDB/MySQL 5.7+ or 8.x)
- A modern browser

---

## 2. Installation & Execution (Exact Commands)

### Step 1 — Start MySQL in XAMPP
1. Open **XAMPP Control Panel**.
2. Click **Start** next to **Apache** (optional) and **MySQL**.
3. Ensure MySQL is running on port `3306` with user `root` and an empty password (default XAMPP setup). If you set a password, update `DB_PASSWORD` in `backend/.env`.

### Step 2 — Configure environment variables

PowerShell (from project root):

```powershell
cd backend
Copy-Item .env.example .env
```

Edit `backend/.env` as needed:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=s3prz_journal_platform
DB_PORT=3306
JWT_SECRET=replace_with_a_long_random_secret
ADMIN_DEFAULT_EMAIL=admin@s3prz.com
ADMIN_DEFAULT_PASSWORD=Admin@123
```

> The database (`s3prz_journal_platform`) and all **17 tables** are created automatically when the backend starts. Existing records are **never deleted** on restart.
> If you prefer to import the schema manually, use `database/setup.sql` via phpMyAdmin or `mysql -u root < database/setup.sql`.

### Step 3 — Install dependencies

Open **two terminals** at the project root:

Terminal 1 (Backend):
```powershell
cd backend
npm install
```

Terminal 2 (Frontend):
```powershell
cd frontend
npm install
```

### Step 4 — Run the application

Terminal 1 (Backend):
```powershell
cd backend
node server.js
```
Backend API runs at **http://localhost:5000**

Terminal 2 (Frontend):
```powershell
cd frontend
npm run dev
```
Public website runs at **http://localhost:5173** (Vite proxies `/api` and `/uploads` to port 5000).

**Alternative (production build served by backend):**
```powershell
cd frontend
npm run build
cd ../backend
node server.js
```
Then open **http://localhost:5000** — the backend serves the built React app plus the API.

### Default Admin Login

- URL: **http://localhost:5173/admin/login** (or `/admin/login` on port 5000)
- Email: `admin@s3prz.com`
- Password: `Admin@123`

Change these credentials via `ADMIN_DEFAULT_EMAIL` / `ADMIN_DEFAULT_PASSWORD` in `.env` **before first start**, or change the password after login.

---

## 3. Project Structure

```text
Journal Management/
├── database/
│   └── setup.sql                  # Optional manual MySQL schema script
├── backend/
│   ├── server.js                  # Express entry point (node server.js)
│   ├── .env.example               # Sample environment file
│   ├── config/db.js               # MySQL connection pool
│   ├── utils/initDb.js            # Auto-create DB, 17 tables, defaults
│   ├── utils/helpers.js           # Slug, boolean, reference helpers
│   ├── middleware/auth.js         # JWT admin protection
│   ├── middleware/upload.js       # Multer file validation & storage
│   ├── routes/
│   │   ├── auth.js                # Login, profile, change password
│   │   ├── settings.js            # Website appearance & content settings
│   │   ├── journals.js            # Multi-journal CRUD
│   │   ├── pages.js               # Journal rich content pages
│   │   ├── menus.js               # Journal sidebar menu CRUD
│   │   ├── sections.js            # Home page section builder
│   │   ├── archives.js            # Volumes, Issues, Articles, Authors
│   │   ├── editorialBoard.js      # Per-journal editorial boards
│   │   ├── submissions.js         # Article submissions + review status
│   │   ├── editorApplications.js  # Join as Editor applications
│   │   ├── media.js               # Central media library
│   │   ├── contact.js             # Contact messages
│   │   └── dashboard.js           # Dashboard stats & activity logs
│   └── uploads/                   # Uploaded images, covers, PDFs, DOCX
└── frontend/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx                # Public & Admin routes
        ├── styles.css             # Theme variables & layout styles
        ├── lib/api.js             # Axios instance + auth header
        ├── context/AppContext.jsx # Dynamic settings, theme, toasts
        ├── components/            # Header, Footer, RichTextEditor, FileUpload...
        └── pages/public/          # Home, About, Journals, Journal page, Forms
            pages/admin/           # Dashboard, CMS, Archives, Settings...
```

---

## 4. Database Tables (17)

`admins`, `website_settings`, `page_sections`, `journals`, `journal_pages`, `journal_menus`, `editorial_board`, `volumes`, `issues`, `articles`, `article_authors`, `submissions`, `submission_files`, `editor_applications`, `media`, `contact_messages`, `activity_logs`.

Foreign keys enforce `journal_id → journals.id`, `volume_id → volumes.id`, `issue_id → issues.id`, `article_id → articles.id`, and menu parent relationships with `ON DELETE CASCADE` / `SET NULL`.

---

## 5. Public Website Routes

| Route | Description |
|---|---|
| `/` | Dynamic home page (Hero, Our Journals, About Publisher, Publish With Us, Join as Editor, Contact) |
| `/about` | Publisher information |
| `/journals` | All active journals with search |
| `/journals/:slug` | Dedicated journal home page with sticky sidebar |
| `/journals/:slug/:section` | Journal sections (`aims-scope`, `editorial-board`, `archives`, `author-guidelines`, `reviewer-guidelines`, `editor-guidelines`, `publication-ethics`, `open-access-policy`, `plagiarism-policy`, `apc`, `indexing`, `contact`, `submit-article`, `join-editor`) |
| `/submission` | Public article submission form with unique reference number |
| `/join-editor` | Editor application form with verification code & CV upload |
| `/contact` | Contact details & message form |

All public content (including logo, colors, typography, section order/visibility, journal pages and menus) is loaded from MySQL — there is no hardcoded journal content in React components.

---

## 6. Admin Portal Routes

| Route | Module |
|---|---|
| `/admin/login` | JWT login |
| `/admin/dashboard` | Counts, recent activities and submissions |
| `/admin/journals`, `/admin/journals/add`, `/admin/journals/:id` | Multi-journal CRUD, status toggle, display order, cover/logo upload, preview |
| `/admin/pages` | Page Builder (sections: colors, typography, images, spacing, order, visibility) + Journal Pages rich content editor |
| `/admin/archives`, `/admin/volumes`, `/admin/issues`, `/admin/articles` | Full archive hierarchy, multiple authors/affiliations, PDF uploads, publish/draft status |
| `/admin/editorial-board` | Per-journal editors with photos and display order |
| `/admin/submissions` | Search/filter, manuscript download, status update, assign editor, comments, email author |
| `/admin/editor-applications` | CV download, approve/reject, admin notes |
| `/admin/menus` | Per-journal menu names, order, visibility, links and dropdown children |
| `/admin/media` | Central upload library (images, covers, PDFs, DOC/DOCX), preview, copy path, delete |
| `/admin/website-settings` | Branding, header/footer, theme colors, fonts, container/section sizing, hero/about/contact content, SEO |
| `/admin/contact-messages` | View, reply, archive, delete messages |

### Rich Text Editor Features
Bold, Italic, Underline, Strikethrough, H1–H4, Paragraph, Font family, Font size, Font color, Background color, Align Left/Center/Right/Justify, Bullet & Numbered lists, Indentation, Line spacing, Paragraph spacing, Hyperlinks, Images (with width, alignment & caption), Tables, Horizontal divider button (`<hr>`), Undo/Redo, and full HTML Source editing. Formatted HTML is stored verbatim in MySQL and rendered on public journal pages.

---

## 7. Uploading Your Own Assets

No reference screenshot images are bundled as final assets. Upload your own journal covers, logos, hero backgrounds, editor photos, and PDFs through:
- **Admin → Media Library**, or
- The **Upload / Choose from Library** controls in Journal, Section, Editorial Board, and Archive forms, or
- The public Submission / Join as Editor forms for manuscripts and CVs.

Uploaded files are stored in `backend/uploads/{images,covers,profiles,documents,manuscripts,cvs}/` and their paths are saved in MySQL (`media` table / entity columns).

Allowed uploads: `JPG, PNG, WEBP, GIF, SVG, PDF, DOC, DOCX` (max 15 MB).

---

## 8. Troubleshooting

- **Cannot connect to database**: Start MySQL in XAMPP and verify `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_PORT` in `backend/.env`.
- **Port 5000 in use**: Change `PORT` in `backend/.env` (and update the Vite proxy target in `frontend/vite.config.js` if changed).
- **Login fails**: Ensure only one admin was created before changing `ADMIN_DEFAULT_PASSWORD`; the default created on first start is `admin@s3prz.com` / `Admin@123`.
- **Uploads not visible**: Make sure the backend is running (`node server.js`) since it serves `/uploads`.
