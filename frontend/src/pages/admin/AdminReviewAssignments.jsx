import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';

const EMPTY = { journal_id: '', submission_id: '', reviewer_id: '', assignment_date: '', review_deadline: '', review_status: 'Assigned', review_comments: '' };

export default function AdminReviewAssignments() {
  const { notify } = useApp();
  const [journals, setJournals] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [items, setItems] = useState([]);
  const [filterJournal, setFilterJournal] = useState('');
  const [search, setSearch] = useState('');
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const params = {};
      if (filterJournal) params.journal_id = filterJournal;
      if (search) params.search = search;
      const r = await api.get('/review-assignments', { params });
      setItems(r.data);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  useEffect(() => { api.get('/journals?all=1').then((r) => setJournals(r.data)).catch(() => {}); }, []);
  useEffect(() => { load(); }, [filterJournal]);

  useEffect(() => {
    const jid = form.journal_id || filterJournal;
    if (!jid) { setReviewers([]); setSubmissions([]); return; }
    api.get('/reviewers', { params: { journal_id: jid } }).then((r) => setReviewers(r.data)).catch(() => {});
    api.get('/submissions', { params: { journal_id: jid } }).then((r) => setSubmissions(r.data)).catch(() => {});
  }, [form.journal_id, filterJournal, show]);

  const openAdd = () => { setEditing(null); setForm({ ...EMPTY, journal_id: filterJournal || journals[0]?.id || '' }); setShow(true); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({
      journal_id: r.journal_id, submission_id: r.submission_id, reviewer_id: r.reviewer_id,
      assignment_date: (r.assignment_date || '').slice(0, 10), review_deadline: (r.review_deadline || '').slice(0, 10),
      review_status: r.review_status || 'Assigned', review_comments: r.review_comments || '',
    });
    setShow(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) { await api.put(`/review-assignments/${editing.id}`, form); notify('Assignment updated'); }
      else { await api.post('/review-assignments', form); notify('Reviewer assigned'); }
      setShow(false); load();
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this review assignment?')) return;
    try { await api.delete(`/review-assignments/${id}`); notify('Assignment deleted'); load(); } catch (err) { notify(errMsg(err), 'error'); }
  };

  const statusBadge = (s) => {
    const v = (s || '').toLowerCase();
    if (v.includes('complete') || v.includes('accept')) return 'success';
    if (v.includes('pending') || v.includes('assigned')) return 'active';
    if (v.includes('reject') || v.includes('overdue')) return 'danger';
    return 'inactive';
  };

  const filtered = items.filter((r) => !search || `${r.article_title} ${r.reference_number} ${r.reviewer_name}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Review Assignments</h1>
          <p className="admin-page-sub">Assign reviewers to submissions and track review status per journal.</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-primary" onClick={openAdd}><i className="bi bi-plus-lg me-1" />Assign Reviewer</button>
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
            <input className="form-control" placeholder="Search submission, reference, reviewer..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="col-md-3 text-muted small">{filtered.length} assignment(s)</div>
        </div>
      </div>

      <div className="admin-card p-0 overflow-hidden">
        <div className="table-responsive">
          <table className="admin-table mb-0">
            <thead><tr><th>Submission</th><th>Reviewer</th><th>Journal</th><th>Assigned</th><th>Deadline</th><th>Status</th><th style={{width:140}}>Actions</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="fw-semibold">{r.article_title || '-'}</div>
                    <div className="small text-muted">{r.reference_number || ''}</div>
                  </td>
                  <td>{r.reviewer_name || '-'}</td>
                  <td>{r.journal_short_name || r.journal_name || '-'}</td>
                  <td>{r.assignment_date ? String(r.assignment_date).slice(0, 10) : '-'}</td>
                  <td>{r.review_deadline ? String(r.review_deadline).slice(0, 10) : '-'}</td>
                  <td><span className={`navy-badge ${statusBadge(r.review_status)}`}>{r.review_status || 'Assigned'}</span></td>
                  <td>
                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(r)}>Edit</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => remove(r.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="7"><div className="admin-empty"><i className="bi bi-clipboard2-check" />No review assignments found.</div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {show && (
        <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(11,31,58,.45)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{editing ? 'Edit Review Assignment' : 'Assign Reviewer'}</h5>
                <button type="button" className="btn-close" onClick={() => setShow(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Journal *</label>
                      <select className="form-select" value={form.journal_id} onChange={(e) => setForm({ ...form, journal_id: e.target.value, submission_id: '', reviewer_id: '' })} required>
                        <option value="">Select journal</option>
                        {journals.map((j) => <option key={j.id} value={j.id}>{j.short_name || j.full_name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Submission *</label>
                      <select className="form-select" value={form.submission_id} onChange={(e) => setForm({ ...form, submission_id: e.target.value })} required>
                        <option value="">Select submission</option>
                        {submissions.map((s) => <option key={s.id} value={s.id}>{s.reference_number ? `${s.reference_number} — ` : ''}{s.article_title}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Reviewer *</label>
                      <select className="form-select" value={form.reviewer_id} onChange={(e) => setForm({ ...form, reviewer_id: e.target.value })} required>
                        <option value="">Select reviewer</option>
                        {reviewers.map((r) => <option key={r.id} value={r.id}>{r.full_name} ({r.email})</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Review Status</label>
                      <select className="form-select" value={form.review_status} onChange={(e) => setForm({ ...form, review_status: e.target.value })}>
                        {['Assigned', 'In Review', 'Completed', 'Accepted', 'Revision Requested', 'Rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Assignment Date</label>
                      <input type="date" className="form-control" value={form.assignment_date} onChange={(e) => setForm({ ...form, assignment_date: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Review Deadline</label>
                      <input type="date" className="form-control" value={form.review_deadline} onChange={(e) => setForm({ ...form, review_deadline: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Review Comments / Notes</label>
                      <textarea className="form-control" rows="4" value={form.review_comments} onChange={(e) => setForm({ ...form, review_comments: e.target.value })} />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShow(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : (editing ? 'Update Assignment' : 'Assign Reviewer')}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
