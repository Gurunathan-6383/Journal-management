import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';

const EMPTY = { journal_id: '', full_name: '', email: '', affiliation: '', expertise: '', status: 'active' };

export default function AdminReviewers() {
  const { notify } = useApp();
  const [journals, setJournals] = useState([]);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [filterJournal, setFilterJournal] = useState('');
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const params = {};
      if (filterJournal) params.journal_id = filterJournal;
      if (search) params.search = search;
      const r = await api.get('/reviewers', { params });
      setItems(r.data);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  useEffect(() => { api.get('/journals?all=1').then((r) => { setJournals(r.data); if (r.data[0] && !form.journal_id) setForm((f) => ({ ...f, journal_id: r.data[0].id })); }).catch(() => {}); }, []);
  useEffect(() => { load(); }, [filterJournal]);

  const openAdd = () => { setEditing(null); setForm({ ...EMPTY, journal_id: filterJournal || journals[0]?.id || '' }); setShow(true); };
  const openEdit = (r) => { setEditing(r); setForm({ journal_id: r.journal_id, full_name: r.full_name || '', email: r.email || '', affiliation: r.affiliation || '', expertise: r.expertise || '', status: r.status || 'active' }); setShow(true); };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) { await api.put(`/reviewers/${editing.id}`, form); notify('Reviewer updated'); }
      else { await api.post('/reviewers', form); notify('Reviewer added'); }
      setShow(false); load();
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this reviewer?')) return;
    try { await api.delete(`/reviewers/${id}`); notify('Reviewer deleted'); load(); } catch (err) { notify(errMsg(err), 'error'); }
  };

  const filtered = items.filter((r) => !search || `${r.full_name} ${r.email} ${r.affiliation} ${r.expertise}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Reviewers</h1>
          <p className="admin-page-sub">Manage reviewers for each journal and use them in review assignments.</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-primary" onClick={openAdd}><i className="bi bi-plus-lg me-1" />Add Reviewer</button>
        </div>
      </div>

      <div className="admin-card mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label">Journal</label>
            <select className="form-select" value={filterJournal} onChange={(e) => setFilterJournal(e.target.value)}>
              <option value="">All journals</option>
              {journals.map((j) => <option key={j.id} value={j.id}>{j.short_name || j.full_name}</option>)}
            </select>
          </div>
          <div className="col-md-5">
            <label className="form-label">Search</label>
            <input className="form-control" placeholder="Search name, email, expertise..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="col-md-3">
            <div className="text-muted small">{filtered.length} reviewer(s)</div>
          </div>
        </div>
      </div>

      <div className="admin-card p-0 overflow-hidden">
        <div className="table-responsive">
          <table className="admin-table mb-0">
            <thead><tr><th>Reviewer</th><th>Email</th><th>Journal</th><th>Affiliation</th><th>Expertise</th><th>Status</th><th style={{width:140}}>Actions</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="fw-semibold">{r.full_name}</td>
                  <td>{r.email}</td>
                  <td>{r.journal_short_name || r.journal_name || '-'}</td>
                  <td className="text-muted">{r.affiliation || '-'}</td>
                  <td className="text-muted">{r.expertise || '-'}</td>
                  <td><span className={`navy-badge ${r.status === 'active' ? 'success' : 'inactive'}`}>{r.status || 'active'}</span></td>
                  <td>
                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(r)}>Edit</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => remove(r.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="7"><div className="admin-empty"><i className="bi bi-person-check" />No reviewers found. Add a reviewer to get started.</div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {show && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(11,31,58,.45)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{editing ? 'Edit Reviewer' : 'Add Reviewer'}</h5>
                <button type="button" className="btn-close" onClick={() => setShow(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Journal *</label>
                      <select className="form-select" value={form.journal_id} onChange={(e) => setForm({ ...form, journal_id: e.target.value })} required>
                        <option value="">Select journal</option>
                        {journals.map((j) => <option key={j.id} value={j.id}>{j.short_name || j.full_name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Reviewer Name *</label>
                      <input className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Email *</label>
                      <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Affiliation</label>
                      <input className="form-control" value={form.affiliation} onChange={(e) => setForm({ ...form, affiliation: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Expertise / Subject Area</label>
                      <textarea className="form-control" rows="3" value={form.expertise} onChange={(e) => setForm({ ...form, expertise: e.target.value })} />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShow(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : (editing ? 'Update Reviewer' : 'Add Reviewer')}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
