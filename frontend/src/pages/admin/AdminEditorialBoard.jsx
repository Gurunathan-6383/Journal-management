import React, { useEffect, useState } from 'react';
import api, { fileUrl, errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import FileUpload from '../../components/FileUpload';

const EMPTY = { journal_id: '', full_name: '', designation: '', qualification: '', affiliation: '', country: '', specialization: '', email: '', profile_photo: '', bio: '', editor_type: 'Editorial Board Member', display_order: 0, is_active: true };

export default function AdminEditorialBoard() {
  const { notify } = useApp();
  const [list, setList] = useState([]);
  const [journals, setJournals] = useState([]);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/editorial-board', { params: { all: 1 } }).then((r) => setList(r.data)).catch(() => {});

  useEffect(() => {
    load();
    api.get('/journals', { params: { all: 1 } }).then((r) => setJournals(r.data)).catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = form.id ? await api.put(`/editorial-board/${form.id}`, form) : await api.post('/editorial-board', form);
      notify(res.data.message); setForm(null); load();
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSaving(false); }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete ${row.full_name}?`)) return;
    try { await api.delete(`/editorial-board/${row.id}`); notify('Deleted'); load(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };

  const filtered = list.filter((e) => !filter || String(e.journal_id) === String(filter));

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div><h4 className="fw-bold mb-0">Editorial Board</h4><p className="text-muted small mb-0">Manage a separate editorial board for each journal</p></div>
        <div className="d-flex gap-2">
          <select className="form-select form-select-sm" style={{ width: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All Journals</option>{journals.map((j) => <option key={j.id} value={j.id}>{j.short_name || j.full_name}</option>)}
          </select>
          <button className="btn btn-primary btn-sm" onClick={() => setForm({ ...EMPTY, journal_id: filter || (journals[0]?.id || '') })}><i className="bi bi-plus-lg me-1" />Add Editor</button>
        </div>
      </div>
      <div className="admin-card table-responsive">
        <table className="admin-table">
          <thead><tr><th>Photo</th><th>Name</th><th>Journal</th><th>Designation</th><th>Affiliation</th><th>Specialization</th><th>Order</th><th>Active</th><th>Actions</th></tr></thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={9} className="text-center text-muted py-4">No editors added yet.</td></tr>}
            {filtered.map((e) => (
              <tr key={e.id}>
                <td>{e.profile_photo ? <img src={fileUrl(e.profile_photo)} alt="" className="rounded-circle" style={{ width: 42, height: 42, objectFit: 'cover' }} /> : <i className="bi bi-person-circle fs-4 text-muted" />}</td>
                <td><strong>{e.full_name}</strong><div className="small text-muted">{e.email}</div></td>
                <td className="small">{e.journal_short_name}</td>
                <td className="small">{e.designation}</td>
                <td className="small">{e.affiliation} {e.country}</td>
                <td className="small">{e.specialization}</td>
                <td>{e.display_order}</td>
                <td><span className={`badge ${e.is_active ? 'bg-success' : 'bg-secondary'}`}>{e.is_active ? 'Yes' : 'No'}</span></td>
                <td className="text-nowrap"><button className="btn btn-sm btn-outline-primary me-1" onClick={() => setForm({ ...e, is_active: Boolean(e.is_active) })}><i className="bi bi-pencil" /></button><button className="btn btn-sm btn-outline-danger" onClick={() => remove(e)}><i className="bi bi-trash" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.55)' }} role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form className="modal-content" onSubmit={save}>
              <div className="modal-header"><h5 className="modal-title">{form.id ? 'Edit Editor' : 'Add Editor'}</h5><button type="button" className="btn-close" onClick={() => setForm(null)} /></div>
              <div className="modal-body row g-3">
                <div className="col-md-6"><label className="form-label required">Journal</label><select required className="form-select" value={form.journal_id} onChange={(e) => setForm({ ...form, journal_id: e.target.value })}><option value="">Select journal</option>{journals.map((j) => <option key={j.id} value={j.id}>{j.full_name}</option>)}</select></div>
                <div className="col-md-6"><label className="form-label required">Full Name</label><input required className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Designation</label><input className="form-control" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Qualification</label><input className="form-control" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Affiliation</label><input className="form-control" value={form.affiliation} onChange={(e) => setForm({ ...form, affiliation: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Country</label><input className="form-control" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Specialization</label><input className="form-control" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Email</label><input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Role / Type</label><input className="form-control" value={form.editor_type} onChange={(e) => setForm({ ...form, editor_type: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label">Display Order</label><input type="number" className="form-control" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: e.target.value })} /></div>
                <div className="col-12"><label className="form-label">Profile Photo</label><FileUpload value={form.profile_photo} onChange={(v) => setForm({ ...form, profile_photo: v })} type="profiles" /></div>
                <div className="col-12"><label className="form-label">Short Bio</label><textarea rows={2} className="form-control" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
                <div className="col-12"><div className="form-check form-switch"><input className="form-check-input" type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /><label className="form-check-label">Active</label></div></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Cancel</button><button disabled={saving} className="btn btn-primary">{saving ? 'Saving...' : 'Save Editor'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
