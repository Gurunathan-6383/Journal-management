import React, { useEffect, useState } from 'react';
import api, { fileUrl, errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';

const STATUSES = ['Pending', 'Under Review', 'Revision Required', 'Accepted', 'Rejected', 'Published'];

export default function AdminSubmissions() {
  const { notify } = useApp();
  const [list, setList] = useState([]);
  const [journals, setJournals] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [journalId, setJournalId] = useState('');
  const [selected, setSelected] = useState(null);

  const load = () => api.get('/submissions', { params: { search, status, journal_id: journalId } }).then((r) => setList(r.data)).catch(() => {});

  useEffect(() => {
    api.get('/journals', { params: { all: 1 } }).then((r) => setJournals(r.data)).catch(() => {});
  }, []);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [search, status, journalId]);

  const save = async () => {
    try {
      const res = await api.put(`/submissions/${selected.id}`, {
        status: selected.status, editorial_comments: selected.editorial_comments, assigned_editor: selected.assigned_editor,
      });
      notify(res.data.message); setSelected(null); load();
    } catch (e) { notify(errMsg(e), 'error'); }
  };

  const remove = async (row) => {
    if (!window.confirm('Delete this submission?')) return;
    try { await api.delete(`/submissions/${row.id}`); notify('Deleted'); load(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };

  return (
    <div>
      <h4 className="fw-bold mb-1">Article Submissions</h4>
      <p className="text-muted small mb-3">Review manuscripts, assign editors, add comments and update status.</p>
      <div className="admin-card mb-3">
        <div className="row g-2">
          <div className="col-md-5"><input className="form-control form-control-sm" placeholder="Search by title, author, email or reference..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div className="col-md-3"><select className="form-select form-select-sm" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All Statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="col-md-3"><select className="form-select form-select-sm" value={journalId} onChange={(e) => setJournalId(e.target.value)}><option value="">All Journals</option>{journals.map((j) => <option key={j.id} value={j.id}>{j.short_name || j.full_name}</option>)}</select></div>
          <div className="col-md-1"><button className="btn btn-sm btn-outline-secondary w-100" onClick={load}><i className="bi bi-arrow-clockwise" /></button></div>
        </div>
      </div>
      <div className="admin-card table-responsive">
        <table className="admin-table">
          <thead><tr><th>Reference</th><th>Article</th><th>Author</th><th>Journal</th><th>Manuscript</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={8} className="text-center text-muted py-4">No submissions found.</td></tr>}
            {list.map((s) => (
              <tr key={s.id}>
                <td><code>{s.reference_number}</code></td>
                <td><strong className="small">{s.article_title}</strong></td>
                <td className="small">{s.author_name}<div className="text-muted">{s.email}</div></td>
                <td className="small">{s.journal_short_name}</td>
                <td>{s.manuscript_path ? <a href={fileUrl(s.manuscript_path)} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary py-0"><i className="bi bi-download" /></a> : '—'}</td>
                <td><span className="badge bg-info text-dark">{s.status}</span></td>
                <td className="small">{s.created_at?.slice(0, 10)}</td>
                <td className="text-nowrap"><button className="btn btn-sm btn-outline-primary me-1" onClick={() => setSelected({ ...s })}><i className="bi bi-pencil-square me-1" />Manage</button><button className="btn btn-sm btn-outline-danger" onClick={() => remove(s)}><i className="bi bi-trash" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.55)' }} role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Submission {selected.reference_number}</h5><button className="btn-close" onClick={() => setSelected(null)} /></div>
              <div className="modal-body">
                <h6 className="fw-bold">{selected.article_title}</h6>
                <p className="small mb-2"><strong>Author:</strong> {selected.author_name} ({selected.email}) · <strong>Journal:</strong> {selected.journal_full_name}</p>
                <p className="small mb-2"><strong>Affiliation:</strong> {selected.affiliation || '—'} · <strong>Country:</strong> {selected.country || '—'} · <strong>Phone:</strong> {selected.phone || '—'}</p>
                <p className="small mb-2"><strong>Keywords:</strong> {selected.keywords || '—'}</p>
                <div className="p-3 bg-light rounded small mb-3"><strong>Abstract</strong><div>{selected.abstract || '—'}</div></div>
                {selected.cover_letter && <div className="p-3 bg-light rounded small mb-3"><strong>Cover Letter</strong><div>{selected.cover_letter}</div></div>}
                {selected.manuscript_path && <p className="small mb-3"><a href={fileUrl(selected.manuscript_path)} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary"><i className="bi bi-download me-1" />Download Manuscript</a></p>}
                <div className="row g-3">
                  <div className="col-md-6"><label className="form-label">Status</label><select className="form-select" value={selected.status} onChange={(e) => setSelected({ ...selected, status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
                  <div className="col-md-6"><label className="form-label">Assign Editor</label><input className="form-control" value={selected.assigned_editor || ''} onChange={(e) => setSelected({ ...selected, assigned_editor: e.target.value })} /></div>
                  <div className="col-12"><label className="form-label">Editorial Comments / Status Update</label><textarea rows={4} className="form-control" value={selected.editorial_comments || ''} onChange={(e) => setSelected({ ...selected, editorial_comments: e.target.value })} /></div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setSelected(null)}>Cancel</button>
                <a className="btn btn-outline-primary" href={`mailto:${selected.email}?subject=${encodeURIComponent(`Manuscript Status Update: ${selected.reference_number}`)}&body=${encodeURIComponent(`Dear ${selected.author_name},\n\nThe status of your manuscript "${selected.article_title}" (${selected.reference_number}) has been updated to: ${selected.status}.\n\n${selected.editorial_comments || ''}\n\nRegards,\nEditorial Office`)}`}><i className="bi bi-envelope me-1" />Email Author</a>
                <button className="btn btn-primary" onClick={save}>Save & Send Update</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
