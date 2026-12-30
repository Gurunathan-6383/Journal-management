import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import api, { errMsg } from '../../lib/api';

export default function JoinEditorPage({ defaultJournal }) {
  const { settings, notify } = useApp();
  const [journals, setJournals] = useState([]);
  const [form, setForm] = useState({ title: '', full_name: '', email: '', phone: '', country: '', journal_id: defaultJournal?.id ? String(defaultJournal.id) : '', affiliation: '', specialization: '', qualification: '', cv_path: '', cv_name: '', verification_code: '' });
  const [captcha, setCaptcha] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState('');

  const makeCode = () => String(Math.floor(1000 + Math.random() * 9000));
  useEffect(() => {
    setCaptcha(makeCode());
    api.get('/journals').then((r) => setJournals(r.data)).catch(() => {});
  }, []);

  const uploadCv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/api/public-upload?type=cvs', fd);
      setForm((f) => ({ ...f, cv_path: res.data.file_path, cv_name: res.data.original_name }));
      notify('CV uploaded');
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setUploading(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.verification_code.trim() !== captcha) return notify('Verification code does not match', 'error');
    setSubmitting(true);
    try {
      const res = await api.post('/editor-applications', form);
      setDone(res.data.reference_number);
      notify(res.data.message);
      setForm({ title: '', full_name: '', email: '', phone: '', country: '', journal_id: '', affiliation: '', specialization: '', qualification: '', cv_path: '', cv_name: '', verification_code: '' });
      setCaptcha(makeCode());
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSubmitting(false); }
  };

  return (
    <>
      <section className="py-5" style={{ background: 'linear-gradient(120deg,#00193d,var(--brand-primary))', color: '#fff' }}>
        <div className="container py-3">
          <span className="kicker text-light opacity-75">Editorial Opportunities</span>
          <h1 className="display-6 fw-bold">{settings?.joinEditor?.heading || 'Join as an Editor'}</h1>
          <p className="lead mb-0 opacity-90">{settings?.joinEditor?.text}</p>
        </div>
      </section>
      <section className="site-section">
        <div className="container" style={{ maxWidth: 860 }}>
          {done && <div className="alert alert-success">Application submitted successfully. Reference: <strong>{done}</strong></div>}
          <div className="admin-card">
            <form onSubmit={submit} className="row g-3">
              <div className="col-md-3"><label className="form-label">Title</label><select className="form-select" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}><option value="">Select</option><option>Dr.</option><option>Prof.</option><option>Mr.</option><option>Ms.</option><option>Mrs.</option></select></div>
              <div className="col-md-9"><label className="form-label required">Full Name</label><input required className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label required">Email</label><input required type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Contact Number</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Country</label><input className="form-control" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Select Journal</label><select className="form-select" value={form.journal_id} onChange={(e) => setForm({ ...form, journal_id: e.target.value })}><option value="">Any journal</option>{journals.map((j) => <option key={j.id} value={j.id}>{j.short_name || j.full_name}</option>)}</select></div>
              <div className="col-12"><label className="form-label">Current Affiliation</label><input className="form-control" value={form.affiliation} onChange={(e) => setForm({ ...form, affiliation: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Field of Specialization</label><input className="form-control" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Qualification</label><input className="form-control" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
              <div className="col-12"><label className="form-label">Upload CV (PDF / DOC / DOCX)</label><input type="file" accept=".pdf,.doc,.docx" className="form-control" onChange={uploadCv} />{form.cv_name && <small className="text-primary d-block mt-1"><i className="bi bi-file-earmark-check me-1" />{form.cv_name}</small>}</div>
              <div className="col-md-6">
                <label className="form-label required">Verification Code</label>
                <div className="d-flex align-items-center gap-3">
                  <input required className="form-control" value={form.verification_code} onChange={(e) => setForm({ ...form, verification_code: e.target.value })} />
                  <span className="fw-bold fs-5 px-3 py-1 rounded border bg-light user-select-none" style={{ letterSpacing: 4, color: 'var(--brand-primary)' }}>{captcha}</span>
                  <button type="button" className="btn btn-sm btn-outline-secondary" title="Refresh code" onClick={() => setCaptcha(makeCode())}><i className="bi bi-arrow-clockwise" /></button>
                </div>
              </div>
              <div className="col-12"><button disabled={submitting || uploading} className="btn btn-primary btn-lg">{submitting ? 'Submitting...' : 'Submit Application'}</button></div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
