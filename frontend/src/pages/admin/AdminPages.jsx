import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import RichTextEditor from '../../components/RichTextEditor';
import FileUpload from '../../components/FileUpload';

const BLANK_SECTION = {
  page_key: 'home', section_key: '', label: '', heading: '', subheading: '', html_content: '',
  background_color: '#ffffff', text_color: '#1f2937', font_size: 16, text_align: 'left',
  image: '', image_position: 'none', image_width: 100, padding_top: 64, padding_bottom: 64,
  margin_top: 0, margin_bottom: 0, width: 'container', is_visible: true, sort_order: 0,
};

export default function AdminPages() {
  const { notify, refreshSite } = useApp();
  const [tab, setTab] = useState('sections');
  const [sections, setSections] = useState([]);
  const [editing, setEditing] = useState(null);
  const [journals, setJournals] = useState([]);
  const [journalId, setJournalId] = useState('');
  const [journalPages, setJournalPages] = useState([]);
  const [activePage, setActivePage] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadSections = () => api.get('/sections').then((r) => setSections(r.data)).catch(() => {});

  useEffect(() => {
    loadSections();
    api.get('/journals', { params: { all: 1 } }).then((r) => {
      setJournals(r.data);
      if (r.data.length) setJournalId(String(r.data[0].id));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!journalId) return;
    api.get('/pages', { params: { journal_id: journalId, all: 1 } }).then((r) => {
      setJournalPages(r.data);
      setActivePage(r.data[0] || null);
    }).catch(() => {});
  }, [journalId]);

  const saveSection = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isNew = !editing.id;
      const res = isNew
        ? await api.post('/sections', editing)
        : await api.put(`/sections/${editing.id}`, editing);
      notify(res.data.message);
      setEditing(null);
      await loadSections();
      refreshSite();
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSaving(false); }
  };

  const quickSectionPatch = async (sec, patch) => {
    try {
      await api.put(`/sections/${sec.id}`, patch);
      loadSections(); refreshSite();
    } catch (e) { notify(errMsg(e), 'error'); }
  };

  const deleteSection = async (sec) => {
    if (!window.confirm(`Delete section "${sec.label}"?`)) return;
    try { await api.delete(`/sections/${sec.id}`); notify('Section deleted'); loadSections(); refreshSite(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };

  const saveJournalPage = async () => {
    if (!activePage) return;
    setSaving(true);
    try {
      const res = await api.put(`/pages/${activePage.id}`, activePage);
      notify(res.data.message);
    } catch (e) { notify(errMsg(e), 'error'); }
    finally { setSaving(false); }
  };

  const setSec = (k, v) => setEditing((s) => ({ ...s, [k]: v }));

  return (
    <div>
      <h4 className="fw-bold mb-1">Page Builder & Content Editor</h4>
      <p className="text-muted small mb-3">Control headings, sections, colors, typography, images, spacing, visibility and order.</p>
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item"><button className={`nav-link ${tab === 'sections' ? 'active' : ''}`} onClick={() => setTab('sections')}>Website Page Sections</button></li>
        <li className="nav-item"><button className={`nav-link ${tab === 'journal' ? 'active' : ''}`} onClick={() => setTab('journal')}>Journal Pages (Rich Content)</button></li>
      </ul>

      {tab === 'sections' && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <span className="small text-muted">Home page sections are rendered in the order shown below.</span>
            <button className="btn btn-primary btn-sm" onClick={() => setEditing({ ...BLANK_SECTION, sort_order: sections.length + 1, section_key: `custom_${Date.now()}` })}>
              <i className="bi bi-plus-lg me-1" />Add Section
            </button>
          </div>
          <div className="admin-card table-responsive">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Page</th><th>Section</th><th>Heading</th><th>Visible</th><th>Actions</th></tr></thead>
              <tbody>
                {sections.map((s, i) => (
                  <tr key={s.id}>
                    <td>
                      <div className="d-flex gap-1">
                        <button className="btn btn-sm btn-outline-secondary py-0 px-2" disabled={i === 0} onClick={() => quickSectionPatch(s, { sort_order: sections[i - 1].sort_order }) }><i className="bi bi-arrow-up" /></button>
                        <button className="btn btn-sm btn-outline-secondary py-0 px-2" disabled={i === sections.length - 1} onClick={() => quickSectionPatch(s, { sort_order: sections[i + 1].sort_order })}><i className="bi bi-arrow-down" /></button>
                      </div>
                    </td>
                    <td><span className="meta-chip">{s.page_key}</span></td>
                    <td><strong>{s.label}</strong><div className="small text-muted">{s.section_key}</div></td>
                    <td className="small text-truncate" style={{ maxWidth: 260 }}>{s.heading}</td>
                    <td><div className="form-check form-switch"><input className="form-check-input" type="checkbox" checked={Boolean(s.is_visible)} onChange={(e) => quickSectionPatch(s, { is_visible: e.target.checked })} /></div></td>
                    <td className="text-nowrap">
                      <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing({ ...s })}><i className="bi bi-pencil" /></button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => deleteSection(s)}><i className="bi bi-trash" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'journal' && (
        <div className="row g-3">
          <div className="col-md-3">
            <div className="admin-card">
              <label className="form-label">Select Journal</label>
              <select className="form-select mb-3" value={journalId} onChange={(e) => setJournalId(e.target.value)}>
                {journals.map((j) => <option key={j.id} value={j.id}>{j.short_name || j.full_name}</option>)}
              </select>
              <label className="form-label">Journal Pages</label>
              <div className="list-group">
                {journalPages.map((p) => (
                  <button key={p.id} className={`list-group-item list-group-item-action small ${activePage?.id === p.id ? 'active' : ''}`} onClick={() => setActivePage({ ...p })}>
                    {p.title} <span className="badge bg-light text-dark ms-1">{p.is_published ? 'Live' : 'Hidden'}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="col-md-9">
            {activePage ? (
              <div className="admin-card">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div><h5 className="fw-bold mb-0">{activePage.title}</h5><small className="text-muted">Key: {activePage.page_key}</small></div>
                  <div className="form-check form-switch"><input className="form-check-input" type="checkbox" checked={Boolean(activePage.is_published)} onChange={(e) => setActivePage({ ...activePage, is_published: e.target.checked })} /><label className="form-check-label small">Published</label></div>
                </div>
                <div className="mb-3"><label className="form-label">Page Heading</label><input className="form-control" value={activePage.title} onChange={(e) => setActivePage({ ...activePage, title: e.target.value })} /></div>
                <div className="mb-3"><label className="form-label">Page Content</label><RichTextEditor value={activePage.content} onChange={(v) => setActivePage((p) => ({ ...p, content: v }))} /></div>
                <div className="row g-3 mb-3">
                  <div className="col-md-6"><label className="form-label">Meta Title</label><input className="form-control" value={activePage.meta_title || ''} onChange={(e) => setActivePage({ ...activePage, meta_title: e.target.value })} /></div>
                  <div className="col-md-6"><label className="form-label">Meta Description</label><input className="form-control" value={activePage.meta_description || ''} onChange={(e) => setActivePage({ ...activePage, meta_description: e.target.value })} /></div>
                </div>
                <button disabled={saving} className="btn btn-primary" onClick={saveJournalPage}>{saving ? 'Saving...' : 'Save & Publish Page'}</button>
              </div>
            ) : <div className="admin-card text-muted">Select a journal and a page to edit.</div>}
          </div>
        </div>
      )}

      {/* Section editor modal */}
      {editing && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.55)' }} role="dialog">
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <form className="modal-content" onSubmit={saveSection}>
              <div className="modal-header"><h5 className="modal-title">Edit Section: {editing.label || 'New Section'}</h5><button type="button" className="btn-close" onClick={() => setEditing(null)} /></div>
              <div className="modal-body row g-3">
                <div className="col-md-4"><label className="form-label required">Section Label</label><input required className="form-control" value={editing.label} onChange={(e) => setSec('label', e.target.value)} /></div>
                <div className="col-md-4"><label className="form-label">Page Key</label><input className="form-control" value={editing.page_key} onChange={(e) => setSec('page_key', e.target.value)} /></div>
                <div className="col-md-4"><label className="form-label">Section Key</label><input className="form-control" value={editing.section_key} onChange={(e) => setSec('section_key', e.target.value)} disabled={Boolean(editing.id)} /></div>
                <div className="col-12"><label className="form-label">Heading</label><input className="form-control" value={editing.heading} onChange={(e) => setSec('heading', e.target.value)} /></div>
                <div className="col-12"><label className="form-label">Subheading / Description</label><textarea rows={2} className="form-control" value={editing.subheading} onChange={(e) => setSec('subheading', e.target.value)} /></div>
                <div className="col-12"><label className="form-label">Custom HTML Content (optional)</label><RichTextEditor value={editing.html_content} onChange={(v) => setSec('html_content', v)} /></div>
                <div className="col-md-3"><label className="form-label">Background Color</label><input type="color" className="form-control form-control-color w-100" value={editing.background_color || '#ffffff'} onChange={(e) => setSec('background_color', e.target.value)} /></div>
                <div className="col-md-3"><label className="form-label">Text Color</label><input type="color" className="form-control form-control-color w-100" value={editing.text_color || '#1f2937'} onChange={(e) => setSec('text_color', e.target.value)} /></div>
                <div className="col-md-3"><label className="form-label">Font Size (px)</label><input type="number" className="form-control" value={editing.font_size} onChange={(e) => setSec('font_size', e.target.value)} /></div>
                <div className="col-md-3"><label className="form-label">Text Alignment</label><select className="form-select" value={editing.text_align} onChange={(e) => setSec('text_align', e.target.value)}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option><option value="justify">Justify</option></select></div>
                <div className="col-md-4"><label className="form-label">Section Width</label><select className="form-select" value={editing.width} onChange={(e) => setSec('width', e.target.value)}><option value="container">Container</option><option value="full">Full Width</option></select></div>
                <div className="col-md-4"><label className="form-label">Image Position</label><select className="form-select" value={editing.image_position} onChange={(e) => setSec('image_position', e.target.value)}><option value="none">None</option><option value="background">Background</option><option value="left">Left</option><option value="right">Right</option><option value="top">Top</option></select></div>
                <div className="col-md-4"><label className="form-label">Image Width (%)</label><input type="number" min="10" max="100" className="form-control" value={editing.image_width} onChange={(e) => setSec('image_width', e.target.value)} /></div>
                <div className="col-12"><label className="form-label">Section Image</label><FileUpload value={editing.image} onChange={(v) => setSec('image', v)} type="images" /></div>
                <div className="col-md-2"><label className="form-label">Padding Top</label><input type="number" className="form-control" value={editing.padding_top} onChange={(e) => setSec('padding_top', e.target.value)} /></div>
                <div className="col-md-2"><label className="form-label">Padding Bottom</label><input type="number" className="form-control" value={editing.padding_bottom} onChange={(e) => setSec('padding_bottom', e.target.value)} /></div>
                <div className="col-md-2"><label className="form-label">Margin Top</label><input type="number" className="form-control" value={editing.margin_top} onChange={(e) => setSec('margin_top', e.target.value)} /></div>
                <div className="col-md-2"><label className="form-label">Margin Bottom</label><input type="number" className="form-control" value={editing.margin_bottom} onChange={(e) => setSec('margin_bottom', e.target.value)} /></div>
                <div className="col-md-2"><label className="form-label">Sort Order</label><input type="number" className="form-control" value={editing.sort_order} onChange={(e) => setSec('sort_order', e.target.value)} /></div>
                <div className="col-md-2 d-flex align-items-end"><div className="form-check form-switch mb-2"><input className="form-check-input" type="checkbox" checked={Boolean(editing.is_visible)} onChange={(e) => setSec('is_visible', e.target.checked)} /><label className="form-check-label small">Visible</label></div></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                <button disabled={saving} type="submit" className="btn btn-primary">{saving ? 'Saving...' : 'Save Section'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
