import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import RichTextEditor from '../../components/RichTextEditor';

const EMPTY = {
  label: '',
  slug: '',
  menu_type: 'page',
  status: 'published',
  page_title: '',
  page_heading: '',
  page_description: '',
  page_content: '',
};

const slugify = (s) => String(s || '')
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9\s-]/g, '')
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '');

const isContactMenu = (m) => {
  const key = String(m?.page_key || m?.slug || '').toLowerCase().trim();
  const label = String(m?.label || '').toLowerCase().trim();
  return key === 'contact' || key === 'contact-us' || label === 'contact us' || label === 'contact';
};

export default function AdminMenus() {
  const { notify } = useApp();
  const [searchParams] = useSearchParams();
  const [journals, setJournals] = useState([]);
  const [journalId, setJournalId] = useState(searchParams.get('journal') || '');
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  useEffect(() => {
    api.get('/journals?all=1').then((r) => {
      setJournals(r.data || []);
      if (!journalId && r.data?.[0]) setJournalId(String(r.data[0].id));
    }).catch(() => {});
  }, []);

  const load = async (jid = journalId) => {
    if (!jid) { setItems([]); return; }
    try {
      const r = await api.get('/menus', { params: { journal_id: jid, all: 1 } });
      setItems(r.data || []);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  useEffect(() => { load(); }, [journalId]);

  const roots = useMemo(() => items.filter((m) => !m.parent_id).sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id)), [items]);
  const childrenOf = (id) => items.filter((m) => Number(m.parent_id) === Number(id)).sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id));
  const flat = useMemo(() => {
    const out = [];
    roots.forEach((r) => { out.push({ ...r, _depth: 0 }); childrenOf(r.id).forEach((c) => out.push({ ...c, _depth: 1 })); });
    return out;
  }, [items, roots]);

  const selectedJournal = journals.find((j) => String(j.id) === String(journalId));
  const editingIsContact = !!editing && isContactMenu(editing);

  const openAdd = () => {
    setEditing(null);
    setSlugTouched(false);
    setForm({ ...EMPTY, status: 'published', menu_type: 'page' });
    setShow(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setSlugTouched(true); // don't auto-overwrite existing slug unless user changes label manually logic below
    setForm({
      label: m.label || '',
      slug: m.slug || m.page_key || '',
      menu_type: m.menu_type || 'page',
      status: m.status || 'published',
      page_title: m.page_title || m.title || m.label || '',
      page_heading: m.page_heading || m.page_title || m.label || '',
      page_description: m.page_description || '',
      page_content: m.page_content || '',
    });
    setShow(true);
  };

  const onLabelChange = (value) => {
    setForm((prev) => {
      const next = { ...prev, label: value };
      // Auto-generate slug on create, or when editing only if slug was never manually touched.
      if (!editing && !slugTouched) next.slug = slugify(value);
      if (!editing && !prev.page_title) next.page_title = value;
      if (!editing && !prev.page_heading) next.page_heading = value;
      return next;
    });
  };

  const onSlugChange = (value) => {
    setSlugTouched(true);
    setForm((prev) => ({ ...prev, slug: slugify(value) }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!journalId) return notify('Please select a journal first.', 'error');
    const isContact = !!editing && isContactMenu(editing);
    if (!isContact && !form.label.trim()) return notify('Menu Label is required.', 'error');

    setSaving(true);
    try {
      const payload = {
        journal_id: Number(journalId),
        label: isContact ? (editing?.label || 'Contact Us') : form.label.trim(),
        slug: isContact ? (editing?.slug || editing?.page_key || 'contact') : (form.slug || slugify(form.label)).trim(),
        page_key: editing?.page_key || (isContact ? (editing?.slug || 'contact') : (form.slug || slugify(form.label)).trim()),
        menu_type: isContact ? (editing?.menu_type || 'page') : (form.menu_type || 'page'),
        status: isContact ? (editing?.status || 'published') : (form.status || 'published'),
        page_title: isContact ? (editing?.page_title || 'Contact Us') : (form.page_title || form.label.trim()),
        page_heading: isContact ? (editing?.page_heading || 'Contact Us') : (form.page_heading || form.page_title || form.label.trim()),
        page_description: isContact ? (editing?.page_description || '') : (form.page_description || ''),
        page_content: form.page_content || '',
        // preserve existing values / required backend fields
        parent_id: editing ? (editing.parent_id ?? null) : null,
        sort_order: editing ? (editing.sort_order ?? 0) : (roots.length + 1),
        is_visible: editing ? !!editing.is_visible : true,
        show_in_sidebar: editing ? (editing.show_in_sidebar !== 0) : true,
        link_url: editing?.link_url || '',
        seo_title: editing?.seo_title || (isContact ? (editing?.page_title || 'Contact Us') : (form.page_title || form.label.trim())),
        seo_description: editing?.seo_description || (isContact ? (editing?.page_description || '') : (form.page_description || '')),
      };

      if (editing) {
        await api.put(`/menus/${editing.id}`, payload);
        notify('Menu item saved. Public journal page updated.');
      } else {
        await api.post('/menus', payload);
        notify('Menu item created.');
      }
      setShow(false);
      setEditing(null);
      await load();
    } catch (err) {
      notify(errMsg(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete "${m.label}"${!m.parent_id ? ' and its child items' : ''}?`)) return;
    try {
      await api.delete(`/menus/${m.id}`);
      notify('Menu item deleted');
      load();
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const move = async (m, dir) => {
    const siblings = (m.parent_id ? childrenOf(m.parent_id) : roots).slice();
    const idx = siblings.findIndex((x) => x.id === m.id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return;
    const reordered = siblings.slice();
    [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
    const payload = reordered.map((s, i) => ({ id: s.id, sort_order: i + 1 }));
    try {
      await api.put('/menus/reorder', { items: payload });
      await load();
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const toggleActive = async (m) => {
    try {
      await api.put(`/menus/${m.id}`, { is_visible: !m.is_visible });
      notify(m.is_visible ? 'Menu item deactivated' : 'Menu item activated');
      load();
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const previewUrl = (m) => {
    if (!selectedJournal?.slug) return '#';
    const key = m.page_key || m.slug || 'home';
    return `/journals/${selectedJournal.slug}/${encodeURIComponent(key)}`;
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Journal Sidebar Management</h1>
          <p className="admin-page-sub">Manage each journal&apos;s right-side menu independently.</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-primary" onClick={openAdd} disabled={!journalId}>
            <i className="bi bi-plus-lg me-1" />Add Menu Item
          </button>
        </div>
      </div>

      <div className="admin-card mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-5">
            <label className="form-label">Select Journal</label>
            <select className="form-select" value={journalId} onChange={(e) => setJournalId(e.target.value)}>
              <option value="">Select a journal</option>
              {journals.map((j) => <option key={j.id} value={j.id}>{j.full_name}</option>)}
            </select>
          </div>
          <div className="col-md-7 text-muted small">
            {journalId ? `${flat.length} menu item(s) for ${selectedJournal?.short_name || selectedJournal?.full_name || 'this journal'}.` : 'Choose a journal to manage its sidebar menu.'}
          </div>
        </div>
      </div>

      <div className="admin-card p-0 overflow-hidden">
        <div className="table-responsive">
          <table className="admin-table mb-0">
            <thead>
              <tr>
                <th style={{ width: 110 }}>ORDER</th>
                <th>MENU LABEL</th>
                <th>SLUG</th>
                <th>TYPE</th>
                <th>STATUS</th>
                <th>ACTIVE</th>
                <th style={{ minWidth: 280, width: 280 }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {flat.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="d-flex align-items-center gap-1">
                      <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-2" title="Move up" onClick={() => move(m, -1)}>
                        <i className="bi bi-arrow-up" />
                      </button>
                      <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-2" title="Move down" onClick={() => move(m, 1)}>
                        <i className="bi bi-arrow-down" />
                      </button>
                    </div>
                  </td>
                  <td className={m._depth ? 'ps-4' : 'fw-semibold'}>
                    {m._depth ? <span className="text-muted me-1">↳</span> : null}{m.label}
                  </td>
                  <td className="text-muted">{m.slug || m.page_key || '-'}</td>
                  <td>{(m.menu_type || 'page').toLowerCase() === 'link' ? 'Link' : 'Page'}</td>
                  <td>
                    <span className={`navy-badge ${m.status === 'draft' ? 'draft' : 'success'}`}>
                      {m.status === 'draft' ? 'Draft' : 'Published'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`navy-badge ${m.is_visible ? 'success' : 'inactive'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => toggleActive(m)}
                      title="Toggle active"
                    >
                      {m.is_visible ? 'Yes' : 'No'}
                    </button>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div className="d-flex align-items-center" style={{ gap: 8, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
                      <a className="btn btn-sm btn-outline-secondary text-nowrap d-inline-flex align-items-center gap-1" href={previewUrl(m)} target="_blank" rel="noreferrer" style={{ whiteSpace: 'nowrap' }}>
                        <i className="bi bi-eye" aria-hidden="true" /><span>Preview</span>
                      </a>
                      <button className="btn btn-sm btn-outline-primary text-nowrap d-inline-flex align-items-center gap-1" onClick={() => openEdit(m)} style={{ whiteSpace: 'nowrap' }}>
                        <i className="bi bi-pencil" aria-hidden="true" /><span>Edit</span>
                      </button>
                      <button className="btn btn-sm btn-outline-danger text-nowrap d-inline-flex align-items-center gap-1" onClick={() => remove(m)} style={{ whiteSpace: 'nowrap' }}>
                        <i className="bi bi-trash" aria-hidden="true" /><span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {flat.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="admin-empty">
                      <i className="bi bi-list-nested" />
                      {journalId ? 'No menu items found for this journal.' : 'Select a journal to manage its menu.'}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {show && (
        <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" style={{ background: 'rgba(11,31,58,.45)' }}>
          <div className="modal-dialog modal-xl modal-dialog-centered modal-fullscreen-sm-down" style={{ maxWidth: 'min(1120px, calc(100vw - 2rem))', width: '100%', margin: '1rem auto' }}>
            <div className="modal-content" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div className="modal-header" style={{ flex: '0 0 auto' }}>
                <h5 className="modal-title">
                  {editing ? `Edit Sidebar Item: ${editing.label}` : 'Add Menu Item'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShow(false)} />
              </div>
              <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
                <div className="modal-body" style={{ overflowY: 'auto', flex: '1 1 auto', minHeight: 0, WebkitOverflowScrolling: 'touch' }}>
                  <div className="row g-3">
                    {!editingIsContact && (
                      <>
                        <div className="col-md-6">
                          <label className="form-label">Menu Label *</label>
                          <input
                            className="form-control"
                            value={form.label}
                            onChange={(e) => onLabelChange(e.target.value)}
                            placeholder="Journal Home"
                            required={!editingIsContact}
                          />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Slug</label>
                          <input
                            className="form-control"
                            value={form.slug}
                            onChange={(e) => onSlugChange(e.target.value)}
                            placeholder="journal-home"
                          />
                          <div className="form-text">Automatically suggested from Menu Label. You can edit it manually.</div>
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Menu Type</label>
                          <select className="form-select" value={form.menu_type} onChange={(e) => setForm({ ...form, menu_type: e.target.value })}>
                            <option value="page">Page (custom content)</option>
                            <option value="link">Link</option>
                          </select>
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Status</label>
                          <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                          </select>
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Page Title</label>
                          <input className="form-control" value={form.page_title} onChange={(e) => setForm({ ...form, page_title: e.target.value })} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">Page Heading</label>
                          <input className="form-control" value={form.page_heading} onChange={(e) => setForm({ ...form, page_heading: e.target.value })} />
                        </div>

                        <div className="col-12">
                          <label className="form-label">Page Description</label>
                          <textarea
                            className="form-control"
                            rows="3"
                            value={form.page_description}
                            onChange={(e) => setForm({ ...form, page_description: e.target.value })}
                            placeholder="Short intro description shown below heading."
                          />
                        </div>
                      </>
                    )}

                    <div className="col-12">
                      <label className="form-label">Page Content</label>
                      <RichTextEditor
                        value={form.page_content}
                        onChange={(v) => setForm({ ...form, page_content: v })}
                        minHeight={350}
                        placeholder={editingIsContact ? "Enter the complete Contact Us page content..." : "Write and format the page content for this menu item..."}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer" style={{ flex: '0 0 auto', background: '#fff', borderTop: '1px solid #e2e8f0', position: 'sticky', bottom: 0, zIndex: 2 }}>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShow(false)} style={{ background: '#fff', borderColor: '#cbd5e1', color: '#334155' }}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving} style={{ background: '#0b1f3a', borderColor: '#0b1f3a', color: '#fff' }}>{saving ? 'Saving...' : 'Save Menu Item'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
