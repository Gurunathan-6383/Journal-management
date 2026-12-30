import React, { useEffect, useState } from 'react';
import api, { fileUrl, errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';

export default function AdminEditorApplications() {
  const { notify } = useApp();
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);
  const load = () => api.get('/editor-applications').then((r) => setList(r.data)).catch(() => {});

  useEffect(() => { load(); }, []);

  const update = async (id, patch) => {
    try { const r = await api.put(`/editor-applications/${id}`, patch); notify(r.data.message); setSelected(null); load(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };

  const remove = async (row) => {
    if (!window.confirm('Delete this application?')) return;
    try { await api.delete(`/editor-applications/${row.id}`); notify('Deleted'); load(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };

  return (
    <div>
      <h4 className="fw-bold mb-1">Editor Applications</h4>
      <p className="text-muted small mb-3">Review CVs, approve or reject applications and record notes.</p>
      <div className="admin-card table-responsive">
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Journal</th><th>Specialization</th><th>CV</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={8} className="text-center text-muted py-4">No applications yet.</td></tr>}
            {list.map((a) => (
              <tr key={a.id}>
                <td><strong>{a.title} {a.full_name}</strong><div className="small text-muted">{a.qualification}</div></td>
                <td className="small">{a.email}</td>
                <td className="small">{a.journal_short_name || 'Any'}</td>
                <td className="small">{a.specialization}</td>
                <td>{a.cv_path ? <a href={fileUrl(a.cv_path)} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary py-0"><i className="bi bi-download" /></a> : '—'}</td>
                <td><span className={`badge ${a.status === 'Approved' ? 'bg-success' : a.status === 'Rejected' ? 'bg-danger' : 'bg-warning text-dark'}`}>{a.status}</span></td>
                <td className="small">{a.created_at?.slice(0, 10)}</td>
                <td className="text-nowrap">
                  <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setSelected({ ...a })}><i className="bi bi-eye" /></button>
                  <button className="btn btn-sm btn-success me-1" onClick={() => update(a.id, { status: 'Approved' })}><i className="bi bi-check-lg" /></button>
                  <button className="btn btn-sm btn-outline-danger me-1" onClick={() => update(a.id, { status: 'Rejected' })}><i className="bi bi-x-lg" /></button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(a)}><i className="bi bi-trash" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.55)' }} role="dialog">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Application #{selected.id}</h5><button className="btn-close" onClick={() => setSelected(null)} /></div>
              <div className="modal-body">
                <p className="small mb-1"><strong>Name:</strong> {selected.title} {selected.full_name}</p>
                <p className="small mb-1"><strong>Email:</strong> {selected.email} · <strong>Phone:</strong> {selected.phone}</p>
                <p className="small mb-1"><strong>Country:</strong> {selected.country} · <strong>Journal:</strong> {selected.journal_name || 'Any'}</p>
                <p className="small mb-1"><strong>Affiliation:</strong> {selected.affiliation}</p>
                <p className="small mb-1"><strong>Specialization:</strong> {selected.specialization}</p>
                <p className="small mb-3"><strong>Qualification:</strong> {selected.qualification}</p>
                {selected.cv_path && <p className="mb-3"><a href={fileUrl(selected.cv_path)} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary"><i className="bi bi-download me-1" />Download CV</a></p>}
                <div className="row g-3">
                  <div className="col-md-5"><label className="form-label">Status</label><select className="form-select" value={selected.status} onChange={(e) => setSelected({ ...selected, status: e.target.value })}><option>Pending</option><option>Under Review</option><option>Approved</option><option>Rejected</option></select></div>
                  <div className="col-md-7"><label className="form-label">Admin Notes</label><textarea rows={3} className="form-control" value={selected.admin_notes || ''} onChange={(e) => setSelected({ ...selected, admin_notes: e.target.value })} /></div>
                </div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setSelected(null)}>Cancel</button><button className="btn btn-primary" onClick={() => update(selected.id, { status: selected.status, admin_notes: selected.admin_notes })}>Save</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
