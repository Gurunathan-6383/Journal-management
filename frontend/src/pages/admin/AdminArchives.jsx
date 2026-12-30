import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api, { fileUrl, errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import RichTextEditor from '../../components/RichTextEditor';

const emptyAuthor = () => ({ name: '', affiliation: '', email: '', is_corresponding: false });
const V_EMPTY = () => ({ volume_number: '', title: '', year: new Date().getFullYear(), description: '', display_order: 0, status: 'published' });
const I_EMPTY = (volumeId = '') => ({ volume_id: volumeId || '', issue_number: '', title: '', publication_date: '', description: '', display_order: 0, status: 'published' });
const A_EMPTY = (journalId = '') => ({
  journal_id: journalId || '',
  volume_id: '',
  issue_id: '',
  title: '',
  article_type: 'Research Article',
  authors: [{ ...emptyAuthor(), is_corresponding: true }],
  starting_page: '',
  ending_page: '',
  doi: '',
  doi_url: '',
  received_date: '',
  revised_date: '',
  accepted_date: '',
  published_date: '',
  abstract: '',
  keywords: '',
  full_content: '',
  status: 'published',
  download_allowed: true,
  display_order: 0,
});

const fmtDate = (v) => {
  if (!v) return '-';
  const s = String(v).slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '-';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${d.getFullYear()}`;
};
const fmtDateInput = (v) => {
  if (!v) return '';
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  return '';
};

export default function AdminArchives() {
  const { notify } = useApp();
  const location = useLocation();
  const qsJournal = new URLSearchParams(location.search).get('journal') || '';
  const [journals, setJournals] = useState([]);
  const [journalId, setJournalId] = useState(qsJournal);
  const [step, setStep] = useState('volumes');
  const [volumes, setVolumes] = useState([]);
  const [issues, setIssues] = useState([]);
  const [articles, setArticles] = useState([]);
  const [selectedVolumeId, setSelectedVolumeId] = useState('');
  const [selectedIssueId, setSelectedIssueId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [volumeModal, setVolumeModal] = useState(false);
  const [issueModal, setIssueModal] = useState(false);
  const [articleModal, setArticleModal] = useState(false);
  const [editingVolume, setEditingVolume] = useState(null);
  const [editingIssue, setEditingIssue] = useState(null);
  const [articleEditing, setArticleEditing] = useState(null);
  const [vForm, setVForm] = useState(V_EMPTY());
  const [iForm, setIForm] = useState(I_EMPTY());
  const [aForm, setAForm] = useState(A_EMPTY());
  const [savingArticle, setSavingArticle] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingWord, setUploadingWord] = useState(false);

  useEffect(() => { api.get('/journals?all=1').then((r) => { const list = r.data || []; setJournals(list); if (!journalId && list[0]) setJournalId(String(list[0].id)); }).catch(() => {}); }, []);

  const load = async (jid = journalId) => {
    if (!jid) { setVolumes([]); setIssues([]); setArticles([]); return; }
    const [v, i, a] = await Promise.all([
      api.get('/archives/volumes', { params: { journal_id: jid, all: 1 } }),
      api.get('/archives/issues', { params: { journal_id: jid, all: 1 } }),
      api.get('/archives/articles', { params: { journal_id: jid, all: 1 } }),
    ]);
    setVolumes(v.data || []);
    setIssues(i.data || []);
    setArticles(a.data || []);
  };

  useEffect(() => { setSelectedVolumeId(''); setSelectedIssueId(''); setStep('volumes'); load().catch((e) => notify(errMsg(e), 'error')); }, [journalId]);

  const selectedJournal = journals.find((j) => String(j.id) === String(journalId));
  const selectedVolume = volumes.find((v) => String(v.id) === String(selectedVolumeId));
  const selectedIssue = issues.find((i) => String(i.id) === String(selectedIssueId));

  const volumeIssues = useMemo(() => issues.filter((i) => !selectedVolumeId || String(i.volume_id) === String(selectedVolumeId)), [issues, selectedVolumeId]);
  const issueArticles = useMemo(() => articles.filter((a) => !selectedIssueId || String(a.issue_id) === String(selectedIssueId)), [articles, selectedIssueId]);

  const filteredVolumes = useMemo(() => volumes.filter((v) => (statusFilter === 'all' || v.status === statusFilter) && (!search || `${v.title || ''} volume ${v.volume_number || ''} ${v.year || ''}`.toLowerCase().includes(search.toLowerCase()))), [volumes, statusFilter, search]);
  const filteredIssues = useMemo(() => volumeIssues.filter((i) => (statusFilter === 'all' || i.status === statusFilter) && (!search || `${i.title || ''} issue ${i.issue_number || ''} ${i.volume_number || ''} ${i.year || ''}`.toLowerCase().includes(search.toLowerCase()))), [volumeIssues, statusFilter, search]);
  const filteredArticles = useMemo(() => issueArticles.filter((a) => (statusFilter === 'all' || a.status === statusFilter) && (!search || `${a.title || ''} ${a.author_names || ''} ${a.doi || ''}`.toLowerCase().includes(search.toLowerCase()))), [issueArticles, statusFilter, search]);

  const resetFilters = (nextStep) => { setStep(nextStep); setSearch(''); setStatusFilter('all'); };

  const openAddVolume = () => { setEditingVolume(null); setVForm(V_EMPTY()); setVolumeModal(true); };
  const openEditVolume = (v) => { setEditingVolume(v); setVForm({ volume_number: v.volume_number || '', title: v.title || '', year: v.year || new Date().getFullYear(), description: v.description || '', display_order: v.display_order ?? 0, status: v.status || 'published' }); setVolumeModal(true); };
  const saveVolume = async (e) => {
    e.preventDefault();
    if (!journalId) return notify('Select a journal first.', 'error');
    try {
      const payload = { ...vForm, journal_id: Number(journalId), display_order: Number(vForm.display_order || 0) };
      if (editingVolume) { await api.put(`/archives/volumes/${editingVolume.id}`, payload); notify('Volume updated'); }
      else { await api.post('/archives/volumes', payload); notify('Volume saved'); }
      setVolumeModal(false); setEditingVolume(null); setVForm(V_EMPTY()); load();
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const openAddIssue = (volumeId = '') => {
    if (!journalId) return notify('Select a journal first.', 'error');
    setEditingIssue(null);
    setIForm(I_EMPTY(volumeId || selectedVolumeId || ''));
    setIssueModal(true);
  };
  const openEditIssue = (i) => { setEditingIssue(i); setIForm({ volume_id: i.volume_id || '', issue_number: i.issue_number || '', title: i.title || '', publication_date: fmtDateInput(i.publication_date), description: i.description || '', display_order: i.display_order ?? 0, status: i.status || 'published' }); setIssueModal(true); };
  const saveIssue = async (e) => {
    e.preventDefault();
    if (!journalId) return notify('Select a journal first.', 'error');
    if (!iForm.volume_id) return notify('Volume is required.', 'error');
    try {
      const payload = { ...iForm, journal_id: Number(journalId), volume_id: Number(iForm.volume_id), display_order: Number(iForm.display_order || 0), issue_period: iForm.title || '' };
      if (editingIssue) { await api.put(`/archives/issues/${editingIssue.id}`, payload); notify('Issue updated'); }
      else { await api.post('/archives/issues', payload); notify('Issue saved'); }
      setIssueModal(false); setEditingIssue(null); setIForm(I_EMPTY()); load();
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const del = async (type, id) => {
    if (!window.confirm(`Delete this ${type}?`)) return;
    try { await api.delete(`/archives/${type}s/${id}`); notify(`${type} deleted`); load(); } catch (err) { notify(errMsg(err), 'error'); }
  };
  const togglePublish = async (type, row) => {
    const next = row.status === 'published' ? 'draft' : 'published';
    try { await api.put(`/archives/${type}s/${row.id}`, { status: next }); notify(`${type} ${next}`); load(); } catch (err) { notify(errMsg(err), 'error'); }
  };
  const move = async (type, list, row, dir) => {
    const idx = list.findIndex((x) => x.id === row.id); const swap = idx + dir; if (idx < 0 || swap < 0 || swap >= list.length) return;
    const reordered = list.map((x) => ({ ...x })); [reordered[idx], reordered[swap]] = [reordered[swap], reordered[idx]];
    try { await api.put(`/archives/${type}s/reorder`, { items: reordered.map((x, i) => ({ id: x.id, display_order: i + 1 })) }); load(); } catch (err) { notify(errMsg(err), 'error'); }
  };

  const openAddArticle = () => {
    if (!journalId) return notify('Select a journal first.', 'error');
    setArticleEditing(null);
    setAForm({ ...A_EMPTY(journalId), volume_id: selectedVolumeId || '', issue_id: selectedIssueId || '' });
    setArticleModal(true);
  };
  const openEditArticle = (a) => {
    const authors = (a.authors_list && a.authors_list.length ? a.authors_list : (a.author_names || '').split(',').filter(Boolean).map((n) => ({ author_name: n.trim() }))).map((x, idx) => ({
      name: x.name || x.author_name || '',
      affiliation: x.affiliation || '',
      email: x.email || '',
      is_corresponding: !!x.is_corresponding || (idx === 0 && !(a.authors_list || []).some(y => y.is_corresponding)),
    }));
    if (!authors.length) authors.push({ ...emptyAuthor(), is_corresponding: true });
    setArticleEditing(a);
    setAForm({
      journal_id: a.journal_id, volume_id: a.volume_id || '', issue_id: a.issue_id || '', title: a.title || '', article_type: a.article_type || 'Research Article', authors,
      starting_page: a.starting_page || '', ending_page: a.ending_page || '', doi: a.doi || '', doi_url: a.doi_url || '',
      received_date: fmtDateInput(a.received_date), revised_date: fmtDateInput(a.revised_date), accepted_date: fmtDateInput(a.accepted_date), published_date: fmtDateInput(a.published_date),
      abstract: a.abstract || '', keywords: a.keywords || '', full_content: a.full_content || '', status: a.status || 'published', download_allowed: a.download_allowed !== 0, display_order: a.display_order ?? 0,
    });
    setArticleModal(true);
  };

  const setAuthor = (idx, patch) => setAForm((f) => { const authors = f.authors.map((a, i) => i === idx ? { ...a, ...patch } : a); return { ...f, authors }; });
  const addAuthor = () => setAForm((f) => ({ ...f, authors: [...f.authors, emptyAuthor()] }));
  const removeAuthor = (idx) => setAForm((f) => { let authors = f.authors.filter((_, i) => i !== idx); if (!authors.length) authors = [{ ...emptyAuthor(), is_corresponding: true }]; if (!authors.some(a => a.is_corresponding)) authors[0].is_corresponding = true; return { ...f, authors }; });
  const setCorresponding = (idx) => setAForm((f) => ({ ...f, authors: f.authors.map((a, i) => ({ ...a, is_corresponding: i === idx })) }));

  const filteredVolumesForJournal = volumes.filter((v) => String(v.journal_id) === String(aForm.journal_id || journalId));
  const filteredIssuesForVolume = issues.filter((i) => String(i.journal_id) === String(aForm.journal_id || journalId) && (!aForm.volume_id || String(i.volume_id) === String(aForm.volume_id)));

  const validateArticle = () => {
    if (!aForm.title.trim()) return 'Article Title is required.';
    const named = aForm.authors.filter((a) => a.name && a.name.trim());
    if (!named.length) return 'At least one author name is required.';
    if (!aForm.journal_id || !aForm.volume_id || !aForm.issue_id) return 'Journal, Volume and Issue are required.';
    const ordered = [aForm.received_date, aForm.revised_date, aForm.accepted_date, aForm.published_date].filter(Boolean);
    for (let i = 1; i < ordered.length; i++) { if (new Date(ordered[i]) < new Date(ordered[i - 1])) return 'Editorial dates must be in order: Received → Revised → Accepted → Published.'; }
    if (aForm.starting_page && aForm.ending_page && Number(aForm.ending_page) < Number(aForm.starting_page)) return 'Ending Page cannot be less than Starting Page.';
    return '';
  };

  const saveArticle = async (e) => {
    e.preventDefault();
    const err = validateArticle();
    if (err) return notify(err, 'error');
    setSavingArticle(true);
    try {
      const payload = { ...aForm, journal_id: Number(aForm.journal_id || journalId), volume_id: Number(aForm.volume_id), issue_id: Number(aForm.issue_id), authors: aForm.authors.filter((a) => a.name && a.name.trim()).map((a) => ({ name: a.name.trim(), affiliation: a.affiliation || '', email: a.email || '', is_corresponding: !!a.is_corresponding })), display_order: Number(aForm.display_order || 0), download_allowed: !!aForm.download_allowed };
      if (articleEditing) { await api.put(`/archives/articles/${articleEditing.id}`, payload); notify('Article saved'); await load(); setArticleModal(false); setArticleEditing(null); }
      else { const res = await api.post('/archives/articles', payload); notify(payload.status === 'draft' ? 'Article saved as draft' : 'Article published'); if (res.data.article?.id) setArticleEditing(res.data.article); await load(); }
    } catch (err2) { notify(errMsg(err2), 'error'); }
    finally { setSavingArticle(false); }
  };

  const uploadDocForCurrent = async (file, kind) => {
    if (!file) return;
    if (!articleEditing?.id) return notify('Save the article first, then upload documents.', 'error');
    const ext = (file.name || '').toLowerCase();
    if (kind === 'pdf' && !ext.endsWith('.pdf')) return notify('Please select a PDF file.', 'error');
    if (kind === 'word' && !(ext.endsWith('.doc') || ext.endsWith('.docx'))) return notify('Please select a DOC or DOCX file.', 'error');
    const fd = new FormData(); fd.append('file', file);
    try {
      if (kind === 'pdf') setUploadingPdf(true); else setUploadingWord(true);
      await api.post(`/archives/articles/${articleEditing.id}/documents`, fd);
      notify(`${kind === 'pdf' ? 'PDF' : 'Word document'} uploaded`);
      await load();
      const refreshed = (await api.get('/archives/articles', { params: { journal_id: journalId, all: 1 } })).data.find((x) => x.id === articleEditing.id);
      if (refreshed) setArticleEditing(refreshed);
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setUploadingPdf(false); setUploadingWord(false); }
  };
  const downloadLink = (articleId, doc) => `${(import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')}/archives/articles/${articleId}/documents/${doc.id}/download`;
  const currentPdf = articleEditing?.documents?.find((d) => d.file_type === 'pdf') || (articleEditing?.pdf_path ? { file_path: articleEditing.pdf_path, original_name: 'PDF', id: null } : null);
  const currentWord = articleEditing?.documents?.find((d) => d.file_type === 'doc' || d.file_type === 'docx') || (articleEditing?.word_path ? { file_path: articleEditing.word_path, original_name: 'Word document', id: null } : null);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Archives Management</h1>
          <p className="admin-page-sub">Manage your journal archive structure: Volumes → Issues → Articles.</p>
        </div>
        <div className="admin-actions">
          {selectedJournal?.slug && <a className="btn btn-outline-primary" href={`/journals/${selectedJournal.slug}/archives`} target="_blank" rel="noreferrer">View Public Archives</a>}
          <select className="form-select" style={{ minWidth: 260, maxWidth: 340 }} value={journalId} onChange={(e) => setJournalId(e.target.value)}>
            <option value="">Select Journal</option>
            {journals.map((j) => <option key={j.id} value={j.id}>{j.full_name}</option>)}
          </select>
        </div>
      </div>

      <div className="navy-stepper">
        {[
          ['volumes', 'Volumes', volumes.length],
          ['issues', 'Issues', issues.length],
          ['articles', 'Articles', articles.length],
        ].map(([key, label, count], idx) => (
          <button key={key} type="button" className={`navy-step ${step === key ? 'active' : ''}`} onClick={() => resetFilters(key)} style={{ cursor: 'pointer' }}>
            <span className="step-num">{idx + 1}</span>
            <span>{label}</span>
            <span className="step-count">{count}</span>
          </button>
        ))}
      </div>

      <div className="admin-card mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <h5 className="admin-card-title mb-0" style={{ marginBottom: 0 }}>
            {step === 'volumes' && 'Volumes'}
            {step === 'issues' && `Issues${selectedVolume ? ` — Volume ${selectedVolume.volume_number} (${selectedVolume.year})` : ''}`}
            {step === 'articles' && `Articles${selectedIssue ? ` — Volume ${selectedIssue.volume_number} / Issue ${selectedIssue.issue_number}` : ''}`}
          </h5>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <input className="form-control" style={{ width: 280 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={step === 'volumes' ? 'Search volume number, title or year...' : step === 'issues' ? 'Search issue number, title or year...' : 'Search title, author or DOI...'} />
            <select className="form-select" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            {step === 'volumes' && <button className="btn btn-primary" onClick={openAddVolume} disabled={!journalId}>+ Add New Volume</button>}
            {step === 'issues' && <button className="btn btn-primary" onClick={() => openAddIssue(selectedVolumeId)} disabled={!journalId}>+ Add New Issue</button>}
            {step === 'articles' && <button className="btn btn-primary" onClick={openAddArticle} disabled={!journalId}>+ Add Published Article</button>}
          </div>
        </div>

        {step === 'volumes' && (
          <div className="table-responsive">
            <table className="admin-table mb-0">
              <thead><tr><th>VOLUME TITLE</th><th>PUBLICATION YEAR</th><th>DISPLAY ORDER</th><th>STATUS</th><th>CREATED DATE</th><th style={{ minWidth: 360 }}>ACTIONS</th></tr></thead>
              <tbody>
                {filteredVolumes.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div className="fw-semibold">{v.title || `Volume ${v.volume_number}`}</div>
                      <div className="small text-muted">Volume {v.volume_number}</div>
                    </td>
                    <td>{v.year || '-'}</td>
                    <td>{v.display_order ?? 0}</td>
                    <td><span className={`navy-badge ${v.status === 'published' ? 'success' : 'draft'}`}>{v.status === 'published' ? 'Published' : 'Draft'}</span></td>
                    <td>{fmtDate(v.created_at)}</td>
                    <td>
                      <div className="d-flex gap-1 flex-wrap align-items-center">
                        <button className="btn btn-sm btn-outline-primary" onClick={() => { setSelectedVolumeId(String(v.id)); setSelectedIssueId(''); resetFilters('issues'); }}>View Issues</button>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => { setSelectedVolumeId(String(v.id)); openAddIssue(v.id); }}>Add Issue</button>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => togglePublish('volume', v)}>{v.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => openEditVolume(v)}>Edit</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => del('volume', v.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredVolumes.length === 0 && <tr><td colSpan="6"><div className="admin-empty"><i className="bi bi-folder" />No volumes found.</div></td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {step === 'issues' && (
          <div className="table-responsive">
            <table className="admin-table mb-0">
              <thead><tr><th>ISSUE TITLE</th><th>ISSUE NUMBER</th><th>VOLUME</th><th>PUBLICATION DATE</th><th>DISPLAY ORDER</th><th>STATUS</th><th style={{ minWidth: 320 }}>ACTIONS</th></tr></thead>
              <tbody>
                {filteredIssues.map((i) => (
                  <tr key={i.id}>
                    <td className="fw-semibold">{i.title || `Issue ${i.issue_number}`}</td>
                    <td>{i.issue_number}</td>
                    <td>Volume {i.volume_number || '-'}</td>
                    <td>{fmtDate(i.publication_date)}</td>
                    <td>{i.display_order ?? 0}</td>
                    <td><span className={`navy-badge ${i.status === 'published' ? 'success' : 'draft'}`}>{i.status === 'published' ? 'Published' : 'Draft'}</span></td>
                    <td>
                      <div className="d-flex gap-1 flex-wrap align-items-center">
                        <button className="btn btn-sm btn-outline-primary" onClick={() => { setSelectedVolumeId(String(i.volume_id)); setSelectedIssueId(String(i.id)); resetFilters('articles'); }}>View Articles</button>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => openEditIssue(i)}>Edit</button>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => togglePublish('issue', i)}>{i.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => del('issue', i.id)}>Delete</button>
                        <button className="btn btn-sm btn-outline-secondary" title="Move up" onClick={() => move('issue', filteredIssues, i, -1)}>↑</button>
                        <button className="btn btn-sm btn-outline-secondary" title="Move down" onClick={() => move('issue', filteredIssues, i, 1)}>↓</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredIssues.length === 0 && <tr><td colSpan="7"><div className="admin-empty"><i className="bi bi-files" />No issues found{selectedVolume ? ` for Volume ${selectedVolume.volume_number}` : ''}.</div></td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {step === 'articles' && (
          <div className="table-responsive">
            <table className="admin-table mb-0">
              <thead><tr><th>ARTICLE TITLE</th><th>AUTHORS</th><th>DOI</th><th>PAGE RANGE</th><th>PUBLICATION DATE</th><th>STATUS</th><th style={{ minWidth: 260 }}>ACTIONS</th></tr></thead>
              <tbody>
                {filteredArticles.map((a) => (
                  <tr key={a.id}>
                    <td className="fw-semibold">{a.title}</td>
                    <td>{a.author_names || '-'}</td>
                    <td>{a.doi || '-'}</td>
                    <td>{a.page_range || [a.starting_page, a.ending_page].filter(Boolean).join('-') || '-'}</td>
                    <td>{fmtDate(a.published_date)}</td>
                    <td><span className={`navy-badge ${a.status === 'published' ? 'success' : 'draft'}`}>{a.status === 'published' ? 'Published' : 'Draft'}</span></td>
                    <td>
                      <div className="d-flex gap-1 flex-wrap align-items-center">
                        <a className="btn btn-sm btn-outline-secondary" href={selectedJournal?.slug ? `/journals/${selectedJournal.slug}/archives` : '#'} target="_blank" rel="noreferrer">View</a>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => openEditArticle(a)}>Edit</button>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => togglePublish('article', a)}>{a.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => del('article', a.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredArticles.length === 0 && <tr><td colSpan="7"><div className="admin-empty"><i className="bi bi-file-earmark-text" />No articles found{selectedIssue ? ` for Issue ${selectedIssue.issue_number}` : ''}.</div></td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {volumeModal && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(11,31,58,.45)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              <div className="modal-header"><h5 className="modal-title">{editingVolume ? 'Edit Volume' : 'Add New Volume'}</h5><button type="button" className="btn-close" onClick={() => { setVolumeModal(false); setEditingVolume(null); }} /></div>
              <form onSubmit={saveVolume} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <div className="modal-body" style={{ overflowY: 'auto' }}>
                  <div className="row g-3">
                    <div className="col-md-4"><label className="form-label">Volume Number *</label><input className="form-control" value={vForm.volume_number} onChange={(e)=>setVForm({...vForm,volume_number:e.target.value})} required /></div>
                    <div className="col-md-8"><label className="form-label">Volume Title</label><input className="form-control" value={vForm.title} onChange={(e)=>setVForm({...vForm,title:e.target.value})} /></div>
                    <div className="col-md-4"><label className="form-label">Publication Year *</label><input type="number" className="form-control" value={vForm.year} onChange={(e)=>setVForm({...vForm,year:e.target.value})} required /></div>
                    <div className="col-md-4"><label className="form-label">Display Order</label><input type="number" className="form-control" value={vForm.display_order} onChange={(e)=>setVForm({...vForm,display_order:e.target.value})} /></div>
                    <div className="col-md-4"><label className="form-label">Status</label><select className="form-select" value={vForm.status} onChange={(e)=>setVForm({...vForm,status:e.target.value})}><option value="published">Published</option><option value="draft">Draft</option></select></div>
                    <div className="col-12"><label className="form-label">Description (optional)</label><textarea className="form-control" rows="4" value={vForm.description} onChange={(e)=>setVForm({...vForm,description:e.target.value})} /></div>
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-outline-secondary" style={{ background: '#fff', borderColor: '#cbd5e1', color: '#334155' }} onClick={() => { setVolumeModal(false); setEditingVolume(null); }}>Cancel</button><button type="submit" className="btn btn-primary" style={{ background: '#0b1f3a', borderColor: '#0b1f3a', color: '#fff' }}>Save Volume</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {issueModal && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(11,31,58,.45)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              <div className="modal-header"><h5 className="modal-title">{editingIssue ? 'Edit Issue' : 'Add New Issue'}</h5><button type="button" className="btn-close" onClick={() => { setIssueModal(false); setEditingIssue(null); }} /></div>
              <form onSubmit={saveIssue} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <div className="modal-body" style={{ overflowY: 'auto' }}>
                  <div className="row g-3">
                    <div className="col-md-4"><label className="form-label">Issue Number *</label><input className="form-control" value={iForm.issue_number} onChange={(e)=>setIForm({...iForm,issue_number:e.target.value})} required /></div>
                    <div className="col-md-8"><label className="form-label">Issue Title</label><input className="form-control" value={iForm.title} onChange={(e)=>setIForm({...iForm,title:e.target.value})} /></div>
                    <div className="col-md-6"><label className="form-label">Volume</label><select className="form-select" value={iForm.volume_id} onChange={(e)=>setIForm({...iForm,volume_id:e.target.value})} required><option value="">Select volume</option>{volumes.map((v)=><option key={v.id} value={v.id}>Volume {v.volume_number} ({v.year})</option>)}</select></div>
                    <div className="col-md-6"><label className="form-label">Publication Date</label><input type="date" className="form-control" value={iForm.publication_date} onChange={(e)=>setIForm({...iForm,publication_date:e.target.value})} /></div>
                    <div className="col-md-6"><label className="form-label">Display Order</label><input type="number" className="form-control" value={iForm.display_order} onChange={(e)=>setIForm({...iForm,display_order:e.target.value})} /></div>
                    <div className="col-md-6"><label className="form-label">Status</label><select className="form-select" value={iForm.status} onChange={(e)=>setIForm({...iForm,status:e.target.value})}><option value="published">Published</option><option value="draft">Draft</option></select></div>
                    <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" rows="4" value={iForm.description} onChange={(e)=>setIForm({...iForm,description:e.target.value})} /></div>
                  </div>
                </div>
                <div className="modal-footer"><button type="button" className="btn btn-outline-secondary" style={{ background: '#fff', borderColor: '#cbd5e1', color: '#334155' }} onClick={() => { setIssueModal(false); setEditingIssue(null); }}>Cancel</button><button type="submit" className="btn btn-primary" style={{ background: '#0b1f3a', borderColor: '#0b1f3a', color: '#fff' }}>Save Issue</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {articleModal && (
        <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" style={{ background: 'rgba(11,31,58,.45)' }}>
          <div className="modal-dialog modal-xl modal-dialog-centered modal-fullscreen-sm-down" style={{ maxWidth: 'min(1180px, calc(100vw - 2rem))', width: '100%', margin: '1rem auto' }}>
            <div className="modal-content" style={{ maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div className="modal-header" style={{ flex: '0 0 auto' }}>
                <div>
                  <h5 className="modal-title">{articleEditing ? 'Edit Published Article' : 'Add Published Article'}</h5>
                  <div className="small text-muted">Save article details, then upload PDF/Word documents for this article.</div>
                </div>
                <button type="button" className="btn-close" onClick={() => { setArticleModal(false); setArticleEditing(null); }} />
              </div>
              <form onSubmit={saveArticle} style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
                <div className="modal-body" style={{ overflowY: 'auto', flex: '1 1 auto', minHeight: 0 }}>
                  <div className="mb-4">
                    <h6 className="fw-bold" style={{color:'#0b1f3a'}}>1. BASIC INFORMATION</h6>
                    <div className="row g-3">
                      <div className="col-md-8"><label className="form-label">Article Title *</label><input className="form-control" value={aForm.title} onChange={(e)=>setAForm({...aForm,title:e.target.value})} placeholder="Enter full article title" required /></div>
                      <div className="col-md-4"><label className="form-label">Article Type</label><select className="form-select" value={aForm.article_type} onChange={(e)=>setAForm({...aForm,article_type:e.target.value})}>{['Research Article','Review Article','Case Study','Short Communication','Technical Article','Editorial','Other'].map(t=><option key={t} value={t}>{t}</option>)}</select></div>
                      <div className="col-12">
                        <div className="d-flex justify-content-between align-items-center mb-2"><label className="form-label mb-0">Author Names & Corresponding Author *</label><button type="button" className="btn btn-sm btn-outline-primary" onClick={addAuthor}>+ Add Author</button></div>
                        {aForm.authors.map((au, idx) => (
                          <div key={idx} className="border rounded p-3 mb-2" style={{borderColor:'#e2e8f0'}}>
                            <div className="row g-2 align-items-end">
                              <div className="col-md-4"><label className="form-label">Author {idx+1} Name *</label><input className="form-control" value={au.name} onChange={(e)=>setAuthor(idx,{name:e.target.value})} required={idx===0} /></div>
                              <div className="col-md-3"><label className="form-label">Affiliation</label><input className="form-control" value={au.affiliation} onChange={(e)=>setAuthor(idx,{affiliation:e.target.value})} /></div>
                              <div className="col-md-3"><label className="form-label">Email</label><input type="email" className="form-control" value={au.email} onChange={(e)=>setAuthor(idx,{email:e.target.value})} /></div>
                              <div className="col-md-2"><div className="form-check"><input className="form-check-input" type="radio" name="corrAuthor" checked={!!au.is_corresponding} onChange={()=>setCorresponding(idx)} id={`corr${idx}`} /><label className="form-check-label small" htmlFor={`corr${idx}`}>Corresponding</label></div></div>
                            </div>
                            {aForm.authors.length > 1 && <div className="mt-2"><button type="button" className="btn btn-sm btn-outline-danger" onClick={()=>removeAuthor(idx)}>Remove</button></div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mb-4">
                    <h6 className="fw-bold" style={{color:'#0b1f3a'}}>2. PUBLICATION INFORMATION</h6>
                    <div className="row g-3">
                      <div className="col-md-6"><label className="form-label">Journal Name</label><select className="form-select" value={aForm.journal_id || journalId} onChange={(e)=>setAForm({...aForm,journal_id:Number(e.target.value), volume_id:'', issue_id:''})}><option value="">Select journal</option>{journals.map(j=><option key={j.id} value={j.id}>{j.full_name}</option>)}</select></div>
                      <div className="col-md-3"><label className="form-label">Volume Number</label><select className="form-select" value={aForm.volume_id} onChange={(e)=>setAForm({...aForm,volume_id:e.target.value, issue_id:''})}><option value="">Select volume</option>{filteredVolumesForJournal.map(v=><option key={v.id} value={v.id}>Volume {v.volume_number} ({v.year})</option>)}</select></div>
                      <div className="col-md-3"><label className="form-label">Issue Number</label><select className="form-select" value={aForm.issue_id} onChange={(e)=>setAForm({...aForm,issue_id:e.target.value})}><option value="">Select issue</option>{filteredIssuesForVolume.map(i=><option key={i.id} value={i.id}>Issue {i.issue_number}</option>)}</select></div>
                      <div className="col-md-3"><label className="form-label">Starting Page</label><input type="number" min="1" className="form-control" value={aForm.starting_page} onChange={(e)=>setAForm({...aForm,starting_page:e.target.value})} placeholder="1" /></div>
                      <div className="col-md-3"><label className="form-label">Ending Page</label><input type="number" min="1" className="form-control" value={aForm.ending_page} onChange={(e)=>setAForm({...aForm,ending_page:e.target.value})} placeholder="12" /></div>
                      <div className="col-md-3"><label className="form-label">DOI Number</label><input className="form-control" value={aForm.doi} onChange={(e)=>setAForm({...aForm,doi:e.target.value})} placeholder="10.xxxx/ijctm.2026.001" /></div>
                      <div className="col-md-3"><label className="form-label">DOI URL</label><input type="url" className="form-control" value={aForm.doi_url} onChange={(e)=>setAForm({...aForm,doi_url:e.target.value})} placeholder="https://doi.org/10.xxxx/..." /></div>
                    </div>
                  </div>
                  <div className="mb-4">
                    <h6 className="fw-bold" style={{color:'#0b1f3a'}}>3. EDITORIAL DATES</h6>
                    <div className="row g-3">
                      <div className="col-md-3"><label className="form-label">Received Date</label><input type="date" className="form-control" value={aForm.received_date} onChange={(e)=>setAForm({...aForm,received_date:e.target.value})} /></div>
                      <div className="col-md-3"><label className="form-label">Revised Date (Optional)</label><input type="date" className="form-control" value={aForm.revised_date} onChange={(e)=>setAForm({...aForm,revised_date:e.target.value})} /></div>
                      <div className="col-md-3"><label className="form-label">Accepted Date</label><input type="date" className="form-control" value={aForm.accepted_date} onChange={(e)=>setAForm({...aForm,accepted_date:e.target.value})} /></div>
                      <div className="col-md-3"><label className="form-label">Published Date</label><input type="date" className="form-control" value={aForm.published_date} onChange={(e)=>setAForm({...aForm,published_date:e.target.value})} /></div>
                      <div className="col-12"><div className="small text-muted">Date order (when provided): Received → Revised → Accepted → Published. Display format: DD-MM-YYYY (browser date picker).</div></div>
                    </div>
                  </div>
                  <div className="mb-4">
                    <h6 className="fw-bold" style={{color:'#0b1f3a'}}>4. ARTICLE CONTENT</h6>
                    <div className="row g-3">
                      <div className="col-12"><label className="form-label">Abstract</label><RichTextEditor value={aForm.abstract} onChange={(v)=>setAForm({...aForm,abstract:v})} minHeight={220} placeholder="Enter abstract..." /></div>
                      <div className="col-12"><label className="form-label">Keywords</label><input className="form-control" value={aForm.keywords} onChange={(e)=>setAForm({...aForm,keywords:e.target.value})} placeholder="keyword1, keyword2, keyword3" /><div className="form-text">Use comma-separated keywords.</div></div>
                      <div className="col-12"><label className="form-label">Full Article Content / Manuscript</label><RichTextEditor value={aForm.full_content} onChange={(v)=>setAForm({...aForm,full_content:v})} minHeight={260} placeholder="Optional full article content..." /><div className="form-text">Displayed on the article's full-text page when entered.</div></div>
                    </div>
                  </div>
                  <div className="mb-4">
                    <h6 className="fw-bold" style={{color:'#0b1f3a'}}>5. ARTICLE DOCUMENT UPLOADS</h6>
                    <div className="row g-3">
                      <div className="col-md-6"><label className="form-label">Upload Article PDF</label><input type="file" className="form-control" accept="application/pdf,.pdf" onChange={(e)=>{ uploadDocForCurrent(e.target.files?.[0], 'pdf'); e.target.value=''; }} disabled={!articleEditing?.id || uploadingPdf} /><div className="form-text">{!articleEditing?.id ? 'Save the article first to upload documents.' : (uploadingPdf ? 'Uploading PDF...' : 'PDF only. Replacing will overwrite the existing PDF.')}</div>{currentPdf && <div className="small mt-1 text-success">Selected: {currentPdf.original_name || currentPdf.file_path}</div>}</div>
                      <div className="col-md-6"><label className="form-label">Upload Article Word Document</label><input type="file" className="form-control" accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e)=>{ uploadDocForCurrent(e.target.files?.[0], 'word'); e.target.value=''; }} disabled={!articleEditing?.id || uploadingWord} /><div className="form-text">{!articleEditing?.id ? 'Save the article first to upload documents.' : (uploadingWord ? 'Uploading Word document...' : '.doc/.docx only. Replacing will overwrite the existing Word document.')}</div>{currentWord && <div className="small mt-1 text-success">Selected: {currentWord.original_name || currentWord.file_path}</div>}</div>
                    </div>
                  </div>
                  <div className="mb-2">
                    <h6 className="fw-bold" style={{color:'#0b1f3a'}}>6. PUBLICATION SETTINGS</h6>
                    <div className="row g-3">
                      <div className="col-md-4"><label className="form-label">Article Status</label><select className="form-select" value={aForm.status} onChange={(e)=>setAForm({...aForm,status:e.target.value})}><option value="published">Published</option><option value="draft">Draft</option></select></div>
                      <div className="col-md-4"><label className="form-label">Display Order</label><input type="number" className="form-control" value={aForm.display_order} onChange={(e)=>setAForm({...aForm,display_order:e.target.value})} placeholder="2" /></div>
                      <div className="col-md-4 d-flex align-items-end"><div className="form-check mb-2"><input className="form-check-input" type="checkbox" id="pdfdl" checked={!!aForm.download_allowed} onChange={(e)=>setAForm({...aForm,download_allowed:e.target.checked})} /><label className="form-check-label" htmlFor="pdfdl">Enable PDF Download</label><div className="form-text">Allows PDF download on the public archive when a PDF is uploaded.</div></div></div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer" style={{ flex: '0 0 auto', background: '#fff', borderTop: '1px solid #e2e8f0' }}>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => { setArticleModal(false); setArticleEditing(null); }} style={{ background: '#fff', borderColor: '#cbd5e1', color: '#334155' }}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={savingArticle} style={{ background: '#0b1f3a', borderColor: '#0b1f3a', color: '#fff' }}>{savingArticle ? 'Saving...' : (aForm.status === 'draft' ? 'Save Draft' : 'Publish Article')}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
