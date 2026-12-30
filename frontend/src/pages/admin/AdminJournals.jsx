import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { fileUrl, errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import FileUpload from '../../components/FileUpload';
import RichTextEditor from '../../components/RichTextEditor';

const EMPTY = {
  full_name: '',
  started_year: '2026',
  publication_frequency: 'Two issues per year',
  publication_format: 'Fully Open Access and Online',
  publication_language: 'English',
  subject_area: 'Multidisciplinary Subjects',
  review_process: 'Peer Review',
  contact_email: 'ai@jpub.org',
  short_description: '',
  about_journal: '',
  cover_image: '',
  enabled: true,
  // preserve backend-compatible fields (not shown in the form)
  status: 'active',
  website_status: 'active',
  publication_status: 'active',
  open_access_status: true,
};

const TABS = ['Details', 'Journal Content', 'Sidebar Menu', 'Editorial Board', 'Volumes & Issues'];

export default function AdminJournals() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useApp();
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('Details');
  const [query, setQuery] = useState('');

  const loadList = async () => {
    setLoading(true);
    try { const res = await api.get('/journals?all=1'); setList(res.data); }
    catch (err) { notify(errMsg(err), 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadList(); }, []);
  useEffect(() => {
    if (!id) { setForm({ ...EMPTY }); setTab('Details'); return; }
    if (id === 'new') { setForm({ ...EMPTY }); setTab('Details'); return; }
    api.get(`/journals/${id}?preview=1`).then((r) => {
      const j = r.data || {};
      setForm({
        ...EMPTY,
        ...j,
        started_year: j.started_year ?? '2026',
        publication_frequency: j.publication_frequency || 'Two issues per year',
        publication_format: j.publication_format || 'Fully Open Access and Online',
        publication_language: j.publication_language || 'English',
        subject_area: j.subject_area || 'Multidisciplinary Subjects',
        review_process: j.review_process || 'Peer Review',
        contact_email: j.contact_email || '',
        enabled: j.enabled !== 0 && j.status !== 'inactive',
      });
    }).catch((err) => notify(errMsg(err), 'error'));
  }, [id]);

  const isNew = id === 'new';
  const selected = !isNew && id ? list.find((j) => String(j.id) === String(id)) || form : null;

  const save = async (e) => {
    e?.preventDefault();
    if (!form.full_name || !String(form.full_name).trim()) return notify('Journal Name is required.', 'error');
    if (!form.contact_email || !String(form.contact_email).trim()) return notify('Any Queries / Contact Email is required.', 'error');
    setSaving(true);
    try {
      const payload = {
        ...form,
        enabled: form.enabled ? 1 : 0,
        open_access_status: form.open_access_status ? 1 : 0,
        website_status: form.enabled ? 'active' : 'inactive',
        status: form.enabled ? 'active' : 'inactive',
      };
      if (isNew) {
        const res = await api.post('/journals', payload);
        notify('Journal created');
        await loadList();
        navigate(`/admin/journals/${res.data.journal.id}`);
      } else {
        const res = await api.put(`/journals/${id}`, payload);
        notify('Journal saved');
        setForm((f) => ({ ...f, ...(res.data.journal || {}), enabled: (res.data.journal?.enabled !== 0 && res.data.journal?.status !== 'inactive') }));
        loadList();
      }
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSaving(false); }
  };

  const remove = async (journalId) => {
    if (!window.confirm('Delete this journal and all associated data?')) return;
    try { await api.delete(`/journals/${journalId}`); notify('Journal deleted'); if (String(id) === String(journalId)) navigate('/admin/journals'); loadList(); }
    catch (err) { notify(errMsg(err), 'error'); }
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return list;
    return list.filter((j) => `${j.full_name} ${j.short_name} ${j.slug} ${j.subject_area || ''}`.toLowerCase().includes(q));
  }, [list, query]);

  if (!id) {
    return (
      <div>
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">Journal Management</h1>
            <p className="admin-page-sub">Create and manage independent journals. Each journal gets its own website, menu, content, and archives.</p>
          </div>
          <div className="admin-actions">
            <Link to="/admin/journals/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1" />Add Journal</Link>
          </div>
        </div>

        <div className="admin-card mb-3">
          <div className="row g-2 align-items-end">
            <div className="col-md-5">
              <label className="form-label">Search journals</label>
              <input className="form-control" placeholder="Search by name, slug, subject..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="col-md-3"><div className="text-muted small">{filtered.length} journal(s)</div></div>
          </div>
        </div>

        {loading ? <div className="admin-card">Loading journals...</div> : (
          <div className="journal-admin-grid">
            {filtered.map((j) => (
              <div className="journal-admin-card" key={j.id}>
                <div className="jac-head">
                  {j.logo_image || j.cover_image ? (
                    <img className="jac-logo" src={fileUrl(j.logo_image || j.cover_image)} alt={j.short_name || j.full_name} />
                  ) : (
                    <div className="jac-logo-fallback">{(j.short_name || j.full_name || 'J').slice(0, 2).toUpperCase()}</div>
                  )}
                  <div style={{minWidth:0}}>
                    <h5>{j.full_name}</h5>
                    <div className="jac-short">{j.short_name || j.slug}</div>
                  </div>
                </div>
                <p className="jac-desc">{(j.short_description || 'No short description yet.').slice(0, 140)}</p>
                <div className="jac-meta">
                  <span className={`navy-badge ${j.status === 'active' ? 'success' : 'inactive'}`}>{j.status === 'active' ? 'Active' : 'Inactive'}</span>
                  {j.issn_print && <span className="navy-badge inactive">Print: {j.issn_print}</span>}
                  {j.issn_online && <span className="navy-badge inactive">Online: {j.issn_online}</span>}
                </div>
                <div className="jac-footer">
                  <Link to={`/admin/journals/${j.id}`} className="btn btn-sm btn-primary">Manage</Link>
                  <a href={`/journals/${j.slug}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary">View Public Page</a>
                  <button className="btn btn-sm btn-outline-danger ms-auto" onClick={() => remove(j.id)}>Delete</button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <div className="admin-card"><div className="admin-empty"><i className="bi bi-journal-plus" />No journals yet. Click <strong>Add Journal</strong> to create one.</div></div>}
          </div>
        )}
      </div>
    );
  }

  // Create / Manage view
  return (
    <div>
      <div className="admin-page-header">
        <div>
          <div className="admin-breadcrumb"><Link to="/admin/journals">Journals</Link> <span className="mx-1">/</span> <span>{isNew ? 'Add Journal' : 'Manage'}</span></div>
          <h1 className="admin-page-title">{isNew ? 'Add New Journal' : (form.full_name || 'Manage Journal')}</h1>
          <p className="admin-page-sub">{isNew ? 'Create a new journal. Saving will auto-create its website, default menus, pages, and settings.' : 'Manage journal details, content, sidebar menu, editorial board, and archives.'}</p>
        </div>
        <div className="admin-actions">
          {!isNew && form.slug && <a href={`/journals/${form.slug}`} target="_blank" rel="noreferrer" className="btn btn-outline-primary"><i className="bi bi-box-arrow-up-right me-1" />View Public Page</a>}
          <Link to="/admin/journals" className="btn btn-outline-secondary">Back to All Journals</Link>
        </div>
      </div>

      {!isNew && (
        <div className="admin-tabs">
          {TABS.map((t) => (
            <button key={t} type="button" className={`nav-link ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
      )}

      {(isNew || tab === 'Details') && (
        <form onSubmit={save}>
          <div className="admin-card">
            <h5 className="admin-card-title">Journal Details</h5>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Journal Name *</label>
                <input className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label">Year Started</label>
                <input type="number" className="form-control" value={form.started_year || ''} onChange={(e) => setForm({ ...form, started_year: e.target.value })} placeholder="2026" />
              </div>

              <div className="col-md-6">
                <label className="form-label">Frequency</label>
                <input className="form-control" value={form.publication_frequency || ''} onChange={(e) => setForm({ ...form, publication_frequency: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Format of Publication</label>
                <input className="form-control" value={form.publication_format || ''} onChange={(e) => setForm({ ...form, publication_format: e.target.value })} />
              </div>

              <div className="col-md-6">
                <label className="form-label">Language</label>
                <input className="form-control" value={form.publication_language || ''} onChange={(e) => setForm({ ...form, publication_language: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Subject</label>
                <input className="form-control" value={form.subject_area || ''} onChange={(e) => setForm({ ...form, subject_area: e.target.value })} />
              </div>

              <div className="col-md-6">
                <label className="form-label">Review Process</label>
                <input className="form-control" value={form.review_process || ''} onChange={(e) => setForm({ ...form, review_process: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Any Queries / Contact Email</label>
                <input type="email" className="form-control" value={form.contact_email || ''} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} required />
              </div>

              <div className="col-12">
                <label className="form-label">Short Description</label>
                <textarea className="form-control" rows="4" value={form.short_description || ''} onChange={(e) => setForm({ ...form, short_description: e.target.value })} />
              </div>

              <div className="col-12">
                <label className="form-label">About / Journal Description</label>
                <RichTextEditor value={form.about_journal || ''} onChange={(v) => setForm({ ...form, about_journal: v })} minHeight={220} />
              </div>

              <div className="col-12 col-md-6">
                <FileUpload label="Journal Poster / Cover Image" type="covers" accept="image/*" value={form.cover_image} onChange={(v) => setForm({ ...form, cover_image: v })} />
              </div>

              <div className="col-12">
                <div className="form-check">
                  <input className="form-check-input" type="checkbox" id="enabled" checked={!!form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
                  <label className="form-check-label" htmlFor="enabled">Active (visible on website)</label>
                </div>
              </div>
            </div>

            <div className="mt-4 d-flex justify-content-end gap-2">
              {!isNew && <button type="button" className="btn btn-outline-danger me-auto" onClick={() => remove(id)}>Delete Journal</button>}
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Details'}</button>
            </div>
          </div>
        </form>
      )}

      {!isNew && tab === 'Journal Content' && <JournalContentTab form={form} setForm={setForm} onSave={save} saving={saving} />}

      {!isNew && tab === 'Sidebar Menu' && (
        <div className="admin-card">
          <h5 className="admin-card-title">Sidebar Menu</h5>
          <p className="text-muted small">Manage this journal's sidebar menu items. For full controls (reorder, nested items, page content), use <Link to={`/admin/journal-sidebar?journal=${id}`}>Journal Sidebar Management</Link>.</p>
          <InlineMenuManager journalId={id} notify={notify} />
        </div>
      )}

      {!isNew && tab === 'Editorial Board' && (
        <div className="admin-card">
          <h5 className="admin-card-title">Editorial Board</h5>
          <p className="text-muted small">Manage editorial board members for this journal.</p>
          <InlineEditorialBoard journalId={id} notify={notify} />
        </div>
      )}

      {!isNew && tab === 'Volumes & Issues' && (
        <div className="admin-card">
          <h5 className="admin-card-title">Volumes & Issues</h5>
          <p className="text-muted small">Manage volumes and issues for this journal. For the full stepper workflow, open <Link to={`/admin/archives?journal=${id}`}>Archives Management</Link>.</p>
          <InlineVolumesIssues journalId={id} notify={notify} />
        </div>
      )}
    </div>
  );
}

function JournalContentTab({ form, setForm, onSave, saving }) {
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form onSubmit={onSave}>
      <div className="admin-card">
        <h5 className="admin-card-title">Journal Content</h5>
        <div className="row g-4">
          <div className="col-12"><label className="form-label">About the Journal</label><RichTextEditor value={form.about_journal || ''} onChange={(v) => set('about_journal', v)} minHeight={180} /></div>
          <div className="col-12"><label className="form-label">Aims and Scope</label><RichTextEditor value={form.aims_scope || ''} onChange={(v) => set('aims_scope', v)} minHeight={180} /></div>
          <div className="col-12"><label className="form-label">Author Guidelines</label><RichTextEditor value={form.homepage_intro || ''} onChange={(v) => set('homepage_intro', v)} minHeight={160} placeholder="Author guidelines / homepage intro content..." /></div>
          <div className="col-12"><label className="form-label">Editorial Policy / Journal Information</label><RichTextEditor value={form.journal_info || ''} onChange={(v) => set('journal_info', v)} minHeight={160} /></div>
          <div className="col-12"><label className="form-label">Reviewer Guidelines / Additional Content</label><RichTextEditor value={form.additional_content || ''} onChange={(v) => set('additional_content', v)} minHeight={160} /></div>
        </div>
        <div className="mt-4">
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Content'}</button>
        </div>
      </div>
    </form>
  );
}

function InlineMenuManager({ journalId, notify }) {
  const [items, setItems] = useState([]);
  const load = () => api.get('/menus', { params: { journal_id: journalId, all: 1 } }).then((r) => setItems(r.data)).catch(() => {});
  useEffect(() => { load(); }, [journalId]);
  const roots = items.filter((m) => !m.parent_id).sort((a,b)=>(a.sort_order-b.sort_order)||(a.id-b.id));
  return (
    <div className="table-responsive">
      <table className="admin-table mb-0">
        <thead><tr><th>Order</th><th>Menu Label</th><th>Slug / Key</th><th>Type</th><th>Status</th></tr></thead>
        <tbody>
          {roots.map((m) => (
            <React.Fragment key={m.id}>
              <tr>
                <td>{m.sort_order}</td>
                <td className="fw-semibold">{m.label}</td>
                <td className="text-muted">{m.slug || m.page_key || '-'}</td>
                <td><span className="navy-badge inactive">{m.menu_type || 'page'}</span></td>
                <td><span className={`navy-badge ${m.status === 'draft' ? 'draft' : 'success'}`}>{m.status || 'published'}</span></td>
              </tr>
              {items.filter((c) => Number(c.parent_id) === Number(m.id)).sort((a,b)=>(a.sort_order-b.sort_order)||(a.id-b.id)).map((c) => (
                <tr key={c.id}>
                  <td className="text-muted">{m.sort_order}.{c.sort_order}</td>
                  <td className="ps-4">↳ {c.label}</td>
                  <td className="text-muted">{c.slug || c.page_key || '-'}</td>
                  <td><span className="navy-badge inactive">{c.menu_type || 'page'}</span></td>
                  <td><span className={`navy-badge ${c.status === 'draft' ? 'draft' : 'success'}`}>{c.status || 'published'}</span></td>
                </tr>
              ))}
            </React.Fragment>
          ))}
          {roots.length === 0 && <tr><td colSpan="5" className="text-muted">No menu items.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function InlineEditorialBoard({ journalId, notify }) {
  const empty = { full_name:'', designation:'', role:'Editor', department:'', affiliation:'', country:'', email:'', phone:'', bio:'', profile_image:'', photo_url:'', profile_link:'', orcid_id:'', research_interest:'', display_order:0, is_active:true };
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const load = () => api.get('/editorial-board', { params: { journal_id: journalId, all: 1 } }).then((r) => setItems(r.data)).catch(() => {});
  useEffect(() => { load(); }, [journalId]);
  const save = async (e) => { e.preventDefault(); try { const payload = { ...form, journal_id: journalId, photo_url: form.photo_url || form.profile_image }; if (editing) await api.put(`/editorial-board/${editing}`, payload); else await api.post('/editorial-board', payload); notify('Saved'); setForm(empty); setEditing(null); load(); } catch (err) { notify(errMsg(err), 'error'); } };
  const edit = (m) => { setEditing(m.id); setForm({ ...empty, ...m, profile_image: m.profile_image || m.photo_url || '' }); };
  const del = async (id) => { if (!window.confirm('Delete member?')) return; try { await api.delete(`/editorial-board/${id}`); notify('Deleted'); load(); } catch (err) { notify(errMsg(err), 'error'); } };
  return (
    <div className="row g-3">
      <div className="col-lg-5">
        <form onSubmit={save} className="border rounded p-3 bg-light-subtle">
          <div className="fw-semibold mb-2">{editing ? 'Edit Member' : 'Add Member'}</div>
          <div className="row g-2">
            <div className="col-12"><label className="form-label">Full Name *</label><input className="form-control" value={form.full_name} onChange={(e)=>setForm({...form,full_name:e.target.value})} required /></div>
            <div className="col-md-6"><label className="form-label">Role</label><input className="form-control" value={form.role||''} onChange={(e)=>setForm({...form,role:e.target.value})} placeholder="Editor / Reviewer" /></div>
            <div className="col-md-6"><label className="form-label">Designation</label><input className="form-control" value={form.designation||''} onChange={(e)=>setForm({...form,designation:e.target.value})} /></div>
            <div className="col-12"><label className="form-label">Affiliation</label><input className="form-control" value={form.affiliation||''} onChange={(e)=>setForm({...form,affiliation:e.target.value})} /></div>
            <div className="col-md-6"><label className="form-label">Country</label><input className="form-control" value={form.country||''} onChange={(e)=>setForm({...form,country:e.target.value})} /></div>
            <div className="col-md-6"><label className="form-label">Email</label><input className="form-control" value={form.email||''} onChange={(e)=>setForm({...form,email:e.target.value})} /></div>
            <div className="col-12"><FileUpload label="Photo" type="profiles" accept="image/*" value={form.profile_image || form.photo_url} onChange={(v)=>setForm({...form,profile_image:v,photo_url:v})} /></div>
            <div className="col-12 d-flex gap-2"><button className="btn btn-primary btn-sm" type="submit">{editing ? 'Update' : 'Add'} Member</button>{editing && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={()=>{setEditing(null);setForm(empty);}}>Cancel</button>}</div>
          </div>
        </form>
      </div>
      <div className="col-lg-7">
        <div className="table-responsive">
          <table className="admin-table mb-0"><thead><tr><th>Name</th><th>Role</th><th>Affiliation</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id}><td className="fw-semibold">{m.full_name}</td><td>{m.role || m.designation || '-'}</td><td className="text-muted">{m.affiliation || '-'}</td><td><div className="d-flex gap-1"><button className="btn btn-sm btn-outline-primary" onClick={()=>edit(m)}>Edit</button><button className="btn btn-sm btn-outline-danger" onClick={()=>del(m.id)}>Delete</button></div></td></tr>
              ))}
              {items.length === 0 && <tr><td colSpan="4" className="text-muted">No editorial board members yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InlineVolumesIssues({ journalId, notify }) {
  const [volumes, setVolumes] = useState([]);
  const [issues, setIssues] = useState([]);
  const [vForm, setVForm] = useState({ volume_number:'', year:new Date().getFullYear(), status:'published' });
  const [iForm, setIForm] = useState({ volume_id:'', issue_number:'', year:new Date().getFullYear(), status:'published' });
  const load = async () => {
    const [v, i] = await Promise.all([api.get('/archives/volumes', { params: { journal_id: journalId, all: 1 } }), api.get('/archives/issues', { params: { journal_id: journalId, all: 1 } })]);
    setVolumes(v.data); setIssues(i.data);
  };
  useEffect(() => { load().catch(()=>{}); }, [journalId]);
  const addVolume = async (e) => { e.preventDefault(); try { await api.post('/archives/volumes', { ...vForm, journal_id: journalId }); setVForm({ volume_number:'', year:new Date().getFullYear(), status:'published' }); notify('Volume added'); load(); } catch(err){ notify(errMsg(err),'error'); } };
  const addIssue = async (e) => { e.preventDefault(); try { await api.post('/archives/issues', { ...iForm, journal_id: journalId }); setIForm({ volume_id:'', issue_number:'', year:new Date().getFullYear(), status:'published' }); notify('Issue added'); load(); } catch(err){ notify(errMsg(err),'error'); } };
  return (
    <div className="row g-3">
      <div className="col-lg-5">
        <form onSubmit={addVolume} className="border rounded p-3 mb-3 bg-light-subtle">
          <div className="fw-semibold mb-2">Add Volume</div>
          <div className="row g-2">
            <div className="col-6"><label className="form-label">Volume No. *</label><input className="form-control" value={vForm.volume_number} onChange={(e)=>setVForm({...vForm,volume_number:e.target.value})} required /></div>
            <div className="col-6"><label className="form-label">Year *</label><input className="form-control" value={vForm.year} onChange={(e)=>setVForm({...vForm,year:e.target.value})} required /></div>
            <div className="col-12"><button className="btn btn-primary btn-sm">Add Volume</button></div>
          </div>
        </form>
        <form onSubmit={addIssue} className="border rounded p-3 bg-light-subtle">
          <div className="fw-semibold mb-2">Add Issue</div>
          <div className="row g-2">
            <div className="col-12"><label className="form-label">Volume *</label><select className="form-select" value={iForm.volume_id} onChange={(e)=>setIForm({...iForm,volume_id:e.target.value})} required><option value="">Select volume</option>{volumes.map((v)=><option key={v.id} value={v.id}>Volume {v.volume_number} ({v.year})</option>)}</select></div>
            <div className="col-6"><label className="form-label">Issue No. *</label><input className="form-control" value={iForm.issue_number} onChange={(e)=>setIForm({...iForm,issue_number:e.target.value})} required /></div>
            <div className="col-6"><label className="form-label">Year</label><input className="form-control" value={iForm.year} onChange={(e)=>setIForm({...iForm,year:e.target.value})} /></div>
            <div className="col-12"><button className="btn btn-primary btn-sm">Add Issue</button></div>
          </div>
        </form>
      </div>
      <div className="col-lg-7">
        <div className="fw-semibold mb-2">Volumes</div>
        <ul className="list-group mb-3">{volumes.map((v)=><li key={v.id} className="list-group-item d-flex justify-content-between"><span>Volume {v.volume_number} ({v.year})</span><span className={`navy-badge ${v.status==='published'?'success':'draft'}`}>{v.status}</span></li>)}{volumes.length===0 && <li className="list-group-item text-muted">No volumes.</li>}</ul>
        <div className="fw-semibold mb-2">Issues</div>
        <ul className="list-group">{issues.map((i)=><li key={i.id} className="list-group-item d-flex justify-content-between"><span>Vol {i.volume_number} / Issue {i.issue_number} ({i.year})</span><span className={`navy-badge ${i.status==='published'?'success':'draft'}`}>{i.status}</span></li>)}{issues.length===0 && <li className="list-group-item text-muted">No issues.</li>}</ul>
      </div>
    </div>
  );
}
