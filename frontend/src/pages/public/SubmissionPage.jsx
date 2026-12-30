import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import api, { errMsg } from '../../lib/api';

export default function SubmissionPage({ defaultJournal }) {
  const { notify } = useApp();
  const [params] = useSearchParams();
  const [journals, setJournals] = useState([]);
  const [form, setForm] = useState({
    journal_id: defaultJournal?.id ? String(defaultJournal.id) : (params.get('journal') || ''), article_title: '', author_name: '', email: '', phone: '',
    country: '', affiliation: '', abstract: '', keywords: '', manuscript_path: '', manuscript_name: '',
    cover_letter: '', declaration: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [reference, setReference] = useState('');

  useEffect(() => {
    api.get('/journals').then((r) => {
      setJournals(r.data);
      setForm((f) => ({ ...f, journal_id: f.journal_id || (defaultJournal?.id ? String(defaultJournal.id) : (r.data[0] ? String(r.data[0].id) : '')) }));
    }).catch(() => {});
  }, []);

  const uploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/api/public-upload?type=manuscripts', fd);
      setForm((f) => ({ ...f, manuscript_path: res.data.file_path, manuscript_name: res.data.original_name }));
      notify('Manuscript uploaded');
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setUploading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/submissions', form);
      setReference(res.data.reference_number);
      notify(res.data.message);
      setForm((f) => ({ ...f, article_title: '', author_name: '', email: '', phone: '', country: '', affiliation: '', abstract: '', keywords: '', manuscript_path: '', manuscript_name: '', cover_letter: '', declaration: false }));
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSubmitting(false); }
  };

  return (
    <>
      <section className="py-5" style={{ background: 'linear-gradient(120deg,#00193d,var(--brand-primary))', color: '#fff' }}>
        <div className="container py-3">
          <span className="kicker text-light opacity-75">For Authors</span>
          <h1 className="display-6 fw-bold">Submit Manuscript</h1>
          <p className="lead mb-0 opacity-90">Submit your original research article for peer review.</p>
        </div>
      </section>
      <section className="site-section">
        <div className="container" style={{ maxWidth: 860 }}>
          {reference && (
            <div className="alert alert-success">
              <h5 className="fw-bold mb-1"><i className="bi bi-check-circle me-2" />Submission Received</h5>
              Your reference number is <strong>{reference}</strong>. Please keep it for future correspondence.
            </div>
          )}
          <div className="admin-card">
            <form onSubmit={handleSubmit} className="row g-3">
              <div className="col-12">
                <label className="form-label required">Select Journal</label>
                <select required className="form-select" value={form.journal_id} onChange={(e) => setForm({ ...form, journal_id: e.target.value })}>
                  <option value="">Choose a journal</option>
                  {journals.map((j) => <option key={j.id} value={j.id}>{j.full_name} ({j.short_name})</option>)}
                </select>
              </div>
              <div className="col-12"><label className="form-label required">Article Title</label><input required className="form-control" value={form.article_title} onChange={(e) => setForm({ ...form, article_title: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label required">Author Name</label><input required className="form-control" value={form.author_name} onChange={(e) => setForm({ ...form, author_name: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label required">Email</label><input required type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Contact Number</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="col-md-6"><label className="form-label">Country</label><input className="form-control" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
              <div className="col-12"><label className="form-label">Affiliation</label><input className="form-control" value={form.affiliation} onChange={(e) => setForm({ ...form, affiliation: e.target.value })} /></div>
              <div className="col-12"><label className="form-label">Abstract</label><textarea rows={5} className="form-control" value={form.abstract} onChange={(e) => setForm({ ...form, abstract: e.target.value })} /></div>
              <div className="col-12"><label className="form-label">Keywords</label><input className="form-control" placeholder="Comma separated keywords" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} /></div>
              <div className="col-12">
                <label className="form-label">Manuscript Upload (PDF / DOC / DOCX)</label>
                <input type="file" accept=".pdf,.doc,.docx" className="form-control" onChange={uploadFile} />
                {uploading && <small className="text-primary">Uploading...</small>}
                {form.manuscript_name && <small className="text-primary d-block mt-1"><i className="bi bi-file-earmark-check me-1" />{form.manuscript_name}</small>}
              </div>
              <div className="col-12"><label className="form-label">Cover Letter</label><textarea rows={3} className="form-control" value={form.cover_letter} onChange={(e) => setForm({ ...form, cover_letter: e.target.value })} /></div>
              <div className="col-12">
                <div className="form-check">
                  <input className="form-check-input" type="checkbox" id="decl" checked={form.declaration} onChange={(e) => setForm({ ...form, declaration: e.target.checked })} />
                  <label className="form-check-label" htmlFor="decl">I declare that this manuscript is original, unpublished, and not under consideration elsewhere.</label>
                </div>
              </div>
              <div className="col-12"><button disabled={submitting || uploading} className="btn btn-primary btn-lg">{submitting ? 'Submitting...' : 'Submit Manuscript'}</button></div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
