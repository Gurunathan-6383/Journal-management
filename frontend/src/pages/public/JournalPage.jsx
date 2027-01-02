import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { fileUrl, errMsg, apiBaseUrl } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import RichContent from '../../components/RichContent';

function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? String(d).slice(0, 10) : dt.toLocaleDateString();
}

function stripLeadingPageHeading(html) {
  const src = String(html || '').trim();
  if (!src) return '';
  // Remove a leading page-title heading (H1/H2) so the shared page heading is the only one.
  // Keeps H3+ content headings intact.
  return src.replace(/^\s*<h[1-2][^>]*>[\s\S]*?<\/h[1-2]>\s*/i, '').trim();
}

function downloadUrl(articleId, doc) {
  if (!doc?.id) return fileUrl(doc?.file_path || '');
  return `${apiBaseUrl}/archives/articles/${articleId}/documents/${doc.id}/download`;
}

const PAGE_HEADINGS = {
  'policies': 'Journal Policies',
  'submit-article': 'Submit Your Article',
  'join-us': 'Join Us',
  'join-editor': 'Join Us',
  'contact-us': 'Contact Us',
  'contact': 'Contact Us',
  'aims-scope': 'Aims & Scope',
  'editorial-board': 'Editorial Board',
  'archives': 'Archives',
  'author-guidelines': 'Author Guidelines',
  'reviewer-guidelines': 'Reviewer Guidelines',
  'editor-guidelines': 'Editor Guidelines',
  'apc': 'Article Processing Charges',
  'indexing': 'Indexing',
  'ethical-policy': 'Ethical Policy',
  'open-access-policy': 'Open Access Policy',
  'plagiarism-policy': 'Plagiarism Policy',
  'guidelines': 'Guidelines',
};

const PAGE_DESCRIPTIONS = {
  'submit-article': 'Submit your manuscript for consideration. Complete the form below and our editorial team will review your submission.',
  'join-us': 'Contribute to scholarly publishing by joining our editorial board. We welcome experienced researchers and academics.',
  'join-editor': 'Contribute to scholarly publishing by joining our editorial board. We welcome experienced researchers and academics.',
};

function resolvePageHeading(section, pageTitle) {
  return PAGE_HEADINGS[section] || pageTitle || section.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

function resolvePageDescription(section) {
  return PAGE_DESCRIPTIONS[section] || '';
}

function PageHeading({ title }) {
  return (
    <div className="j-page-heading-block">
      <h1 className="j-page-heading">{title}</h1>
    </div>
  );
}
export default function JournalPage() {
  const { slug, section = 'home' } = useParams();
  const navigate = useNavigate();
  const { notify } = useApp();
  const [journal, setJournal] = useState(null);
  const [pages, setPages] = useState([]);
  const [menus, setMenus] = useState([]);
  const [editors, setEditors] = useState([]);
  const [articles, setArticles] = useState([]);
  const [articlesLoading, setArticlesLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openGroups, setOpenGroups] = useState({});
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    api.get(`/journals/${encodeURIComponent(slug)}`)
      .then(async (r) => {
        if (!alive) return;
        const j = r.data;
        setJournal(j);
        setEditors([]);
        setArticles([]);
        const [pRes, mRes] = await Promise.all([
          api.get('/pages', { params: { journal_id: j.id } }).catch(() => ({ data: [] })),
          api.get('/menus', { params: { journal_id: j.id, sidebar: 1 } }).catch(() => ({ data: [] })),
        ]);
        if (!alive) return;
        setPages(pRes.data || []);
        setMenus(mRes.data || []);
      })
      .catch((e) => { if (alive) setError(errMsg(e, 'Journal not found')); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [slug]);

  // Load heavier journal datasets only for the sections that actually use them.
  useEffect(() => {
    if (!journal?.id) return;
    let alive = true;
    if (section === 'editorial-board') {
      api.get('/editorial-board', { params: { journal_id: journal.id } })
        .then((r) => { if (alive) setEditors(r.data || []); })
        .catch(() => { if (alive) setEditors([]); });
    }
    if (section === 'archives') {
      setArticlesLoading(true);
      api.get('/archives/articles', { params: { journal_id: journal.id } })
        .then((r) => { if (alive) setArticles(r.data || []); })
        .catch(() => { if (alive) setArticles([]); })
        .finally(() => { if (alive) setArticlesLoading(false); });
    }
    return () => { alive = false; };
  }, [journal?.id, section]);

  const pageByKey = useMemo(() => Object.fromEntries(pages.map((p) => [p.page_key, p])), [pages]);
  const menuTree = useMemo(() => {
    const roots = menus.filter((m) => !m.parent_id).sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id));
    return roots.map((r) => ({
      ...r,
      children: menus.filter((m) => Number(m.parent_id) === Number(r.id)).sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id)),
    }));
  }, [menus]);

  const currentMenu = useMemo(() => menus.find((m) => (m.page_key || m.slug) === section) || null, [menus, section]);
  const currentPage = pageByKey[section] || null;
  const activeKey = section || 'home';

  useEffect(() => {
    // Auto-open parent group when a child is active.
    const parent = menus.find((m) => (m.page_key || m.slug) === activeKey && m.parent_id);
    if (parent) setOpenGroups((g) => ({ ...g, [parent.parent_id]: true }));
  }, [activeKey, menus]);

  const go = (key) => { navigate(`/journals/${slug}/${key}`); setMobileNav(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  if (loading) return <div className="journal-site"><div className="container py-5 text-center text-muted">Loading journal...</div></div>;
  if (error || !journal) return <div className="journal-site"><div className="container py-5"><div className="alert alert-danger">{error || 'Journal not found'}</div><Link to="/journals">Back to Journals</Link></div></div>;

  const heroTitle = journal.full_name;
  const heroDesc = journal.short_description || '';
  const cover = fileUrl(journal.cover_image);
  const logo = fileUrl(journal.logo_image);
  const topNav = [
    { key: 'home', label: 'HOME' },
    { key: 'submit-article', label: 'ARTICLE SUBMISSION' },
    { key: 'policies', label: 'POLICIES' },
    { key: 'join-editor', label: 'JOIN US' },
    { key: 'contact', label: 'CONTACT US' },
  ];

  const infoCards = [
    { icon: 'bi-calendar3', label: 'Started Year', value: journal.started_year },
    { icon: 'bi-clock-history', label: 'Publication Frequency', value: journal.publication_frequency },
    { icon: 'bi-file-earmark-text', label: 'Format', value: journal.publication_format },
    { icon: 'bi-translate', label: 'Language', value: journal.publication_language || 'English' },
    { icon: 'bi-diagram-3', label: 'Subject Area', value: journal.subject_area },
    { icon: 'bi-shield-check', label: 'Review Process', value: journal.review_process },
    { icon: 'bi-unlock', label: 'Open Access', value: journal.open_access_status ? 'Yes' : 'No' },
    { icon: 'bi-building', label: 'Publisher', value: journal.publisher_name },
  ].filter((c) => c.value);

  const pageTitle = currentMenu?.page_heading || currentMenu?.page_title || currentPage?.title || (activeKey === 'home' ? `About the Journal` : activeKey.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()));
  const pageContent = currentMenu?.page_content || currentPage?.content || (activeKey === 'home' ? (journal.about_journal || '') : '');

  return (
    <div className="journal-site">
      <div className="j-topbar">
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <div className="d-flex flex-wrap gap-3">
            {journal.contact_email && <a href={`mailto:${journal.contact_email}`}><i className="bi bi-envelope me-1" />{journal.contact_email}</a>}
            {journal.issn_print && <span><i className="bi bi-journal me-1" />ISSN (P): {journal.issn_print}</span>}
            {journal.issn_online && <span><i className="bi bi-journal-richtext me-1" />ISSN (O): {journal.issn_online}</span>}
          </div>
        </div>
      </div>

      <div className="j-backbar">
        <div className="container">
          <Link to="/journals" className="j-back-link">
            <i className="bi bi-arrow-left me-2" aria-hidden="true" />
            <span>Back to Journals</span>
          </Link>
        </div>
      </div>

      <header className="j-navbar">
        <div className="container py-2 d-flex align-items-center justify-content-between gap-3">
          <button type="button" className="j-brand btn btn-link p-0 text-start" onClick={() => go('home')} style={{ textDecoration: 'none' }}>
            {logo ? <img loading="lazy" src={logo} alt={journal.short_name || journal.full_name} /> : <div style={{width:52,height:52,borderRadius:8,background:'var(--navy-900)',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800}}>{(journal.short_name || 'J').slice(0,2).toUpperCase()}</div>}
            <span className="j-brand-text">
              <span className="j-brand-short">{journal.short_name || 'Journal'}</span>
              <span className="j-brand-full">{journal.full_name}</span>
            </span>
          </button>
          <button className="btn btn-outline-secondary d-lg-none" onClick={() => setMobileNav((v) => !v)} aria-label="Toggle navigation">
            <i className={`bi ${mobileNav ? 'bi-x-lg' : 'bi-list'}`} />
          </button>
          <nav className={`j-nav-wrap d-${mobileNav ? 'block' : 'none'} d-lg-flex`}>
            <ul className="j-nav-links">
              {topNav.map((n) => (
                <li key={n.key}>
                  <a href={`/journals/${slug}/${n.key}`} className={activeKey === n.key || (n.key === 'policies' && ['policies','ethical-principles','open-access-policy','plagiarism-policy'].includes(activeKey)) ? 'active' : ''}
                    onClick={(e) => { e.preventDefault(); go(n.key); }}>{n.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {activeKey === 'home' ? (
        <section className="j-hero">
          <div className="container">
            <div className="row g-4 align-items-center">
              <div className="col-lg-4">
                <div className="j-cover-card">
                  {cover ? <img loading="lazy" src={cover} alt={`${journal.full_name} cover`} /> : (
                    <div className="j-cover-fallback">
                      <div style={{fontSize:'2rem', fontWeight:800, marginBottom:'.5rem'}}>{(journal.short_name || 'J').slice(0,4).toUpperCase()}</div>
                      <div style={{fontSize:'.82rem', opacity:.9, textAlign:'center'}}>{journal.full_name}</div>
                    </div>
                  )}
                </div>
              </div>
              <div className="col-lg-8">
                <div style={{fontSize:'.78rem', fontWeight:700, color:'var(--navy-600)', letterSpacing:'.08em', textTransform:'uppercase'}}>Academic Journal</div>
                <h1>{heroTitle}</h1>
                <div className="j-issn-row">
                  {journal.issn_print && <span><strong>ISSN (Print):</strong> {journal.issn_print}</span>}
                  {journal.issn_online && <span><strong>ISSN (Online):</strong> {journal.issn_online}</span>}
                </div>
                <p className="j-hero-desc">{heroDesc || `Welcome to ${journal.full_name}. Explore aims and scope, author guidelines, editorial board, and published archives.`}</p>
                <div className="d-flex flex-wrap gap-2">
                  <button className="btn btn-primary" onClick={() => go('submit-article')}><i className="bi bi-send me-1" />Submit Article</button>
                  <button className="btn btn-outline-primary" onClick={() => go('author-guidelines')}><i className="bi bi-file-text me-1" />Author Guidelines</button>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="j-page-titlebar">
          <div className="container">
            <h1 className="j-page-titlebar-heading">{resolvePageHeading(activeKey, pageTitle)}</h1>
            {resolvePageDescription(activeKey) ? <p className="j-page-titlebar-desc">{resolvePageDescription(activeKey)}</p> : null}
          </div>
        </section>
      )}

      <main className="j-main">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="j-panel">
                <JournalContent
                  journal={journal}
                  section={activeKey}
                  pageTitle={pageTitle}
                  pageContent={pageContent}
                  editors={editors}
                  articles={articles}
                  articlesLoading={articlesLoading}
                  menus={menus}
                  go={go}
                  notify={notify}
                />
              </div>
            </div>
            <div className="col-lg-4">
              <div className="j-menu-card sticky-lg-top" style={{ top: 90 }}>
                <div className="j-menu-head">
                  <div className="title">Journal Menu</div>
                  <div className="journal-name">{journal.full_name}</div>
                </div>
                <div>
                  {menuTree.map((item) => {
                    const hasChildren = item.children && item.children.length > 0;
                    const itemKey = item.page_key || item.slug || String(item.id);
                    const isActive = activeKey === itemKey;
                    const childActive = hasChildren && item.children.some((c) => (c.page_key || c.slug) === activeKey);
                    if (hasChildren) {
                      const open = !!openGroups[item.id] || childActive;
                      return (
                        <div key={item.id}>
                          <button type="button" className={`j-menu-toggle ${childActive ? 'active' : ''}`} onClick={() => setOpenGroups((g) => ({ ...g, [item.id]: !open }))}>
                            <span>{item.label}</span>
                            <i className={`bi ${open ? 'bi-chevron-down' : 'bi-chevron-right'}`} />
                          </button>
                          {open && (
                            <div className="j-submenu">
                              {item.children.map((c) => {
                                const cKey = c.page_key || c.slug || String(c.id);
                                return <a key={c.id} href={`/journals/${slug}/${cKey}`} className={`j-menu-link ${activeKey === cKey ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); go(cKey); }}>{c.label}</a>;
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }
                    if (item.menu_type === 'link' && item.link_url) {
                      return <a key={item.id} href={item.link_url} className="j-menu-link" target="_blank" rel="noreferrer">{item.label}</a>;
                    }
                    return <a key={item.id} href={`/journals/${slug}/${itemKey}`} className={`j-menu-link ${isActive ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); go(itemKey); }}>{item.label}</a>;
                  })}
                  {menuTree.length === 0 && <div className="p-3 text-muted small">Menu will appear here.</div>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>


    </div>
  );
}

function JournalContent({ journal, section, pageTitle, pageContent, editors, articles, articlesLoading, menus, go, notify }) {
  const heading = resolvePageHeading(section, pageTitle);
  if (section === 'editorial-board') {
    const intro = stripLeadingPageHeading(pageContent || '');
    return (
      <div>
        {intro ? <div className="mb-3"><RichContent html={intro} /></div> : null}
        {editors.length > 0 && (
          <div className="row g-3">
          {editors.map((e) => (
            <div key={e.id} className="col-md-6">
              <div className="card h-100" style={{border:'1px solid #e2e8f0', borderRadius:10}}>
                <div className="card-body d-flex gap-3">
                  {e.photo_url ? <img loading="lazy" src={fileUrl(e.photo_url)} alt={e.full_name} style={{width:64,height:64,objectFit:'cover',borderRadius:10,border:'1px solid #e2e8f0'}} /> : <div style={{width:64,height:64,borderRadius:10,background:'#eaf1f8',color:'#0b1f3a',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700}}>{(e.full_name||'E').slice(0,1)}</div>}
                  <div>
                    <div className="fw-bold" style={{color:'#0b1f3a'}}>{e.full_name}</div>
                    <div className="small text-muted">{e.role || e.designation || 'Editorial Board Member'}</div>
                    {e.affiliation && <div className="small">{e.affiliation}</div>}
                    {e.country && <div className="small text-muted">{e.country}</div>}
                    {e.email && <div className="small"><a href={`mailto:${e.email}`}>{e.email}</a></div>}
                  </div>
                </div>
              </div>
            </div>
          ))}
          </div>
        )}
      </div>
    );
  }

  if (section === 'archives') {
    return <JournalArchives journal={journal} articles={articles} loading={articlesLoading} pageContent={pageContent} />;
  }

  if (section === 'submit-article') {
    return <InlineSubmission journal={journal} notify={notify} pageContent={pageContent} />;
  }

  if (section === 'join-editor') {
    return <InlineJoinEditor journal={journal} notify={notify} pageContent={pageContent} />;
  }

  if (section === 'contact') {
    return <InlineContact journal={journal} notify={notify} pageContent={pageContent} />;
  }

  // policies landing: show policy content (child policy buttons removed from page bottom)
  if (section === 'policies') {
    const cleaned = stripLeadingPageHeading(pageContent || '');
    return (
      <div>
        {cleaned ? <RichContent html={cleaned} /> : null}
      </div>
    );
  }

  if (section === 'guidelines') {
    const root = menus.find((m) => (m.page_key === 'guidelines' || m.label?.toLowerCase() === 'guidelines') && !m.parent_id);
    const children = root ? menus.filter((m) => Number(m.parent_id) === Number(root.id)) : [];
    const cleaned = stripLeadingPageHeading(pageContent || '');
    return (
      <div>
        {cleaned ? <RichContent html={cleaned} /> : null}
        {children.length > 0 && (
          <div className="mt-4 d-grid gap-2">
            {children.map((c) => (
              <button key={c.id} className="btn btn-outline-primary text-start" onClick={() => go(c.page_key || c.slug)}>
                <i className="bi bi-file-earmark-text me-2" />{c.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Default: home/about or any CMS page
  const showAboutCards = section === 'home';
  const trimmedContent = (pageContent || '').trim();
  const displayContent = stripLeadingPageHeading(trimmedContent);
  return (
    <div>
      {displayContent ? <RichContent html={displayContent} /> : (trimmedContent ? <RichContent html={trimmedContent} /> : <p className="text-muted">Content for this page will be updated soon.</p>)}
      {showAboutCards && (
        <div className="mt-4">
          <h5 style={{color:'var(--navy-900)', fontWeight:700, marginBottom:'.85rem'}}>Journal Information</h5>
          <div className="j-info-grid">
            {[
              { icon: 'bi-calendar3', label: 'Started Year', value: journal.started_year },
              { icon: 'bi-clock-history', label: 'Frequency', value: journal.publication_frequency },
              { icon: 'bi-file-earmark-text', label: 'Format', value: journal.publication_format },
              { icon: 'bi-translate', label: 'Language', value: journal.publication_language || 'English' },
              { icon: 'bi-diagram-3', label: 'Subject Area', value: journal.subject_area },
              { icon: 'bi-shield-check', label: 'Review Process', value: journal.review_process },
              { icon: 'bi-unlock', label: 'Open Access', value: journal.open_access_status ? 'Yes' : 'No' },
              { icon: 'bi-building', label: 'Publisher', value: journal.publisher_name },
              { icon: 'bi-envelope', label: 'Contact Email', value: journal.contact_email },
            ].filter((c) => c.value).map((c) => (
              <div className="j-info-card" key={c.label}>
                <i className={`bi ${c.icon}`} />
                <div>
                  <div className="lbl">{c.label}</div>
                  <div className="val">{c.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function JournalArchives({ journal, articles, loading = false, pageContent = '' }) {
  const [openArticle, setOpenArticle] = useState(null);
  const published = (articles || []).filter((a) => a.status === 'published' || !a.status);
  const groups = {};
  for (const a of published) {
    const k = `Volume ${a.volume_number || '-'}${a.volume_year ? ` (${a.volume_year})` : ''} � Issue ${a.issue_number || '-'}`;
    if (!groups[k]) groups[k] = [];
    groups[k].push(a);
  }
  const groupKeys = Object.keys(groups);

  const renderArticle = (a, expanded) => {
    const pdfDoc = (a.documents || []).find((d) => d.file_type === 'pdf');
    const wordDoc = (a.documents || []).find((d) => d.file_type === 'doc' || d.file_type === 'docx');
    const pdfAllowed = a.download_allowed !== 0 && a.download_allowed !== false;
    const pdfLink = pdfAllowed ? (pdfDoc ? downloadUrl(a.id, pdfDoc) : (a.pdf_path ? fileUrl(a.pdf_path) : '')) : '';
    const wordLink = wordDoc ? downloadUrl(a.id, wordDoc) : (a.word_path ? fileUrl(a.word_path) : '');
    return (
      <div key={a.id} className="p-3" style={{border:'1px solid #e2e8f0', borderRadius:10, background:'#fff'}}>
        <div className="d-flex flex-wrap justify-content-between gap-2">
          <div style={{minWidth:0}}>
            <button type="button" className="btn btn-link p-0 text-start fw-bold" style={{color:'#0b1f3a', textDecoration:'none'}} onClick={() => setOpenArticle(expanded ? null : a.id)}>{a.title}</button>
            <div className="small text-muted">{a.author_names || ''}</div>
            <div className="small text-muted">
              {a.article_type || 'Research Article'}
              {(a.starting_page || a.ending_page || a.page_range) ? ` � Pages ${a.page_range || [a.starting_page, a.ending_page].filter(Boolean).join('-')}` : ''}
              {a.doi ? ` � DOI: ${a.doi}` : ''}
            </div>
            {a.doi && a.doi_url && <div className="small"><a href={a.doi_url} target="_blank" rel="noreferrer">{a.doi_url}</a></div>}
          </div>
          <div className="d-flex align-items-start gap-2">
            {(pdfLink || wordLink) && (
              <div className="dropdown">
                <button className="btn btn-sm btn-outline-primary dropdown-toggle" data-bs-toggle="dropdown" type="button">Download</button>
                <ul className="dropdown-menu dropdown-menu-end">
                  {pdfLink && <li><a className="dropdown-item" href={pdfLink} target="_blank" rel="noreferrer"><i className="bi bi-file-pdf me-2" />Download PDF</a></li>}
                  {wordLink && <li><a className="dropdown-item" href={wordLink} target="_blank" rel="noreferrer"><i className="bi bi-file-word me-2" />Download Word</a></li>}
                </ul>
              </div>
            )}
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setOpenArticle(expanded ? null : a.id)}>{expanded ? 'Hide' : 'View'}</button>
          </div>
        </div>
        {expanded && (
          <div className="mt-3 pt-3" style={{borderTop:'1px solid #e2e8f0'}}>
            <div className="row g-2 small text-muted mb-3">
              {a.published_date && <div className="col-md-4"><span className="fw-semibold text-dark">Published:</span> {fmtDate(a.published_date)}</div>}
              {a.received_date && <div className="col-md-4"><span className="fw-semibold text-dark">Received:</span> {fmtDate(a.received_date)}</div>}
              {a.accepted_date && <div className="col-md-4"><span className="fw-semibold text-dark">Accepted:</span> {fmtDate(a.accepted_date)}</div>}
            </div>
            {a.abstract && <><div className="small fw-bold text-uppercase text-muted mb-1">Abstract</div><div className="mb-3"><RichContent html={a.abstract} /></div></>}
            {a.keywords && <div className="small mb-3"><span className="fw-semibold">Keywords:</span> {a.keywords}</div>}
            {a.full_content && <><div className="small fw-bold text-uppercase text-muted mb-1">Full Article Content</div><RichContent html={a.full_content} /></>}
          </div>
        )}
      </div>
    );
  };

  const archivesIntro = stripLeadingPageHeading(pageContent || '');
  return (
    <div>
      {archivesIntro ? <div className="mb-3"><RichContent html={archivesIntro} /></div> : null}
      {loading && <div className="text-muted">Loading articles...</div>}
      {!loading && groupKeys.length === 0 && <div className="text-muted">No published articles are available yet.</div>}
      {groupKeys.map((k) => (
        <div key={k} className="mb-4">
          <h6 className="fw-bold" style={{color:'var(--navy-900)'}}>{k}</h6>
          <div className="d-grid gap-3">
            {groups[k].map((a) => renderArticle(a, openArticle === a.id))}
          </div>
        </div>
      ))}
    </div>
  );
}

function InlineSubmission({ journal, notify, pageContent = '' }) {
  const [form, setForm] = useState({ article_title:'', author_name:'', email:'', phone:'', country:'', affiliation:'', abstract:'', keywords:'', manuscript_path:'', manuscript_name:'', cover_letter:'' });
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [reference, setReference] = useState('');
  const uploadFile = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try { const fd = new FormData(); fd.append('file', file); const res = await api.post('/public-upload?type=manuscripts', fd); setForm((f) => ({ ...f, manuscript_path: res.data.file_path, manuscript_name: res.data.original_name || file.name })); notify('Manuscript uploaded'); }
    catch (err) { notify(errMsg(err), 'error'); } finally { setUploading(false); e.target.value=''; }
  };
  const submit = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try { const res = await api.post('/submissions', { ...form, journal_id: journal.id }); setReference(res.data.reference_number || 'Submitted'); notify('Submission received'); setForm({ article_title:'', author_name:'', email:'', phone:'', country:'', affiliation:'', abstract:'', keywords:'', manuscript_path:'', manuscript_name:'', cover_letter:'' }); }
    catch (err) { notify(errMsg(err), 'error'); } finally { setSubmitting(false); }
  };
  const submissionIntro = stripLeadingPageHeading(pageContent || '');
  return (
    <div>
      {submissionIntro ? <div className="mb-3"><RichContent html={submissionIntro} /></div> : null}
      {reference && <div className="alert" style={{background:'#eaf0f7', color:'#00193d', border:'1px solid #cddced'}}>Submission received. Reference: <strong>{reference}</strong></div>}
      <form onSubmit={submit} className="row g-3">
        <div className="col-12"><label className="form-label">Article Title *</label><input className="form-control" value={form.article_title} onChange={(e)=>setForm({...form, article_title:e.target.value})} required /></div>
        <div className="col-md-6"><label className="form-label">Author Name *</label><input className="form-control" value={form.author_name} onChange={(e)=>setForm({...form, author_name:e.target.value})} required /></div>
        <div className="col-md-6"><label className="form-label">Email *</label><input type="email" className="form-control" value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} required /></div>
        <div className="col-md-6"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e)=>setForm({...form, phone:e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">Country</label><input className="form-control" value={form.country} onChange={(e)=>setForm({...form, country:e.target.value})} /></div>
        <div className="col-12"><label className="form-label">Affiliation</label><input className="form-control" value={form.affiliation} onChange={(e)=>setForm({...form, affiliation:e.target.value})} /></div>
        <div className="col-12"><label className="form-label">Abstract</label><textarea className="form-control" rows="5" value={form.abstract} onChange={(e)=>setForm({...form, abstract:e.target.value})} /></div>
        <div className="col-12"><label className="form-label">Keywords</label><input className="form-control" value={form.keywords} onChange={(e)=>setForm({...form, keywords:e.target.value})} placeholder="Comma separated" /></div>
        <div className="col-12"><label className="form-label">Manuscript File</label><input type="file" className="form-control" accept=".pdf,.doc,.docx" onChange={uploadFile} />{uploading && <div className="small text-muted mt-1">Uploading...</div>}{form.manuscript_name && <div className="small text-primary mt-1">Uploaded: {form.manuscript_name}</div>}</div>
        <div className="col-12"><label className="form-label">Cover Letter (optional)</label><textarea className="form-control" rows="3" value={form.cover_letter} onChange={(e)=>setForm({...form, cover_letter:e.target.value})} /></div>
        <div className="col-12"><button className="btn btn-primary" disabled={submitting || uploading}>{submitting ? 'Submitting...' : 'Submit Manuscript'}</button></div>
      </form>
    </div>
  );
}

function InlineJoinEditor({ journal, notify, pageContent = '' }) {
  const [form, setForm] = useState({ full_name:'', email:'', phone:'', country:'', affiliation:'', qualification:'', specialization:'', cv_path:'', cv_name:'' });
  const [saving, setSaving] = useState(false); const [uploading, setUploading] = useState(false); const [done, setDone] = useState(false);
  const uploadCv = async (e) => { const file = e.target.files?.[0]; if (!file) return; setUploading(true); try { const fd=new FormData(); fd.append('file', file); const res = await api.post('/public-upload?type=cvs', fd); setForm((f)=>({...f, cv_path:res.data.file_path, cv_name:res.data.original_name||file.name})); notify('CV uploaded'); } catch(err){ notify(errMsg(err),'error'); } finally { setUploading(false); e.target.value=''; } };
  const submit = async (e) => { e.preventDefault(); setSaving(true); try { await api.post('/editor-applications', { ...form, journal_id: journal.id }); setDone(true); notify('Application submitted'); setForm({ full_name:'', email:'', phone:'', country:'', affiliation:'', qualification:'', specialization:'', cv_path:'', cv_name:'' }); } catch(err){ notify(errMsg(err),'error'); } finally { setSaving(false); } };
  const joinIntro = stripLeadingPageHeading(pageContent || '');
  return (
    <div>
      {joinIntro ? <div className="mb-3"><RichContent html={joinIntro} /></div> : null}
      {done && <div className="alert" style={{background:'#eaf0f7', color:'#00193d', border:'1px solid #cddced'}}>Application submitted successfully. Our team will contact you.</div>}
      <form onSubmit={submit} className="row g-3">
        <div className="col-md-6"><label className="form-label">Full Name *</label><input className="form-control" value={form.full_name} onChange={(e)=>setForm({...form, full_name:e.target.value})} required /></div>
        <div className="col-md-6"><label className="form-label">Email *</label><input type="email" className="form-control" value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} required /></div>
        <div className="col-md-6"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e)=>setForm({...form, phone:e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">Country</label><input className="form-control" value={form.country} onChange={(e)=>setForm({...form, country:e.target.value})} /></div>
        <div className="col-12"><label className="form-label">Affiliation</label><input className="form-control" value={form.affiliation} onChange={(e)=>setForm({...form, affiliation:e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">Qualification</label><input className="form-control" value={form.qualification} onChange={(e)=>setForm({...form, qualification:e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">Specialization</label><input className="form-control" value={form.specialization} onChange={(e)=>setForm({...form, specialization:e.target.value})} /></div>
        <div className="col-12"><label className="form-label">CV (PDF/DOC/DOCX)</label><input type="file" className="form-control" accept=".pdf,.doc,.docx" onChange={uploadCv} />{uploading && <div className="small text-muted mt-1">Uploading...</div>}{form.cv_name && <div className="small text-primary mt-1">Uploaded: {form.cv_name}</div>}</div>
        <div className="col-12"><button className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Submitting...' : 'Submit Application'}</button></div>
      </form>
    </div>
  );
}

function InlineContact({ journal, notify, pageContent = '' }) {
  const content = stripLeadingPageHeading(pageContent || '');
  return (
    <div>
      {content ? (
        <RichContent html={content} />
      ) : (
        <div className="text-muted" style={{ padding: '0.5rem 0' }}>
          Contact information will be updated soon.
        </div>
      )}
    </div>
  );
}
