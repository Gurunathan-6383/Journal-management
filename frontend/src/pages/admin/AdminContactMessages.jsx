import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';

export default function AdminContactMessages() {
  const { notify } = useApp();
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);
  const load = () => api.get('/contact').then((r) => setList(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const update = async (id, status) => {
    try { await api.put(`/contact/${id}`, { status }); notify('Status updated'); setSelected(null); load(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    try { await api.delete(`/contact/${id}`); notify('Deleted'); load(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };

  return (
    <div>
      <h4 className="fw-bold mb-1">Contact Messages</h4>
      <p className="text-muted small mb-3">Messages submitted from the public website</p>
      <div className="admin-card table-responsive">
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Subject</th><th>Message</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={7} className="text-center text-muted py-4">No messages yet.</td></tr>}
            {list.map((m) => (
              <tr key={m.id}>
                <td><strong>{m.name}</strong></td>
                <td className="small">{m.email}</td>
                <td className="small">{m.subject || '—'}</td>
                <td className="small text-truncate" style={{ maxWidth: 300 }}>{m.message}</td>
                <td><span className={`badge ${m.status === 'New' ? 'bg-primary' : 'bg-secondary'}`}>{m.status}</span></td>
                <td className="small">{m.created_at?.slice(0, 10)}</td>
                <td className="text-nowrap"><button className="btn btn-sm btn-outline-primary me-1" onClick={() => setSelected(m)}><i className="bi bi-eye" /></button><button className="btn btn-sm btn-outline-danger" onClick={() => remove(m.id)}><i className="bi bi-trash" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.55)' }} role="dialog">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">{selected.subject || 'Message'}</h5><button className="btn-close" onClick={() => setSelected(null)} /></div>
              <div className="modal-body">
                <p className="small mb-1"><strong>From:</strong> {selected.name} ({selected.email})</p>
                <p className="small text-muted mb-3">{selected.created_at}</p>
                <div className="p-3 bg-light rounded" style={{ whiteSpace: 'pre-wrap' }}>{selected.message}</div>
              </div>
              <div className="modal-footer">
                <a href={`mailto:${selected.email}?subject=${encodeURIComponent('Re: ' + (selected.subject || 'Your enquiry'))}`} className="btn btn-outline-primary">Reply</a>
                <button className="btn btn-secondary" onClick={() => update(selected.id, 'Archived')}>Mark Archived</button>
                <button className="btn btn-primary" onClick={() => update(selected.id, 'Read')}>Mark Read</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
