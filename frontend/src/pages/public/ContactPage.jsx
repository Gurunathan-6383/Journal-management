import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import api, { errMsg } from '../../lib/api';

export default function ContactPage() {
  const { settings, notify } = useApp();
  const c = settings?.contact || {};
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try { const r = await api.post('/contact', form); notify(r.data.message); setForm({ name: '', email: '', subject: '', message: '' }); }
    catch (err) { notify(errMsg(err), 'error'); }
    finally { setSending(false); }
  };

  return (
    <>
      <section className="py-5" style={{ background: 'linear-gradient(120deg,#00193d,var(--brand-primary))', color: '#fff' }}>
        <div className="container py-3">
          <span className="kicker text-light opacity-75">Get in Touch</span>
          <h1 className="display-6 fw-bold">{c.heading || 'Contact Us'}</h1>
          <p className="lead mb-0 opacity-90">{c.intro}</p>
        </div>
      </section>
      <section className="site-section">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-5 contact-info-col d-flex flex-column gap-3">
              <div className="info-card"><div className="d-flex gap-3"><i className="bi bi-envelope fs-4" style={{ color: 'var(--brand-primary)' }} /><div><h6 className="fw-bold mb-0">Email</h6><a href={`mailto:${c.email}`}>{c.email}</a></div></div></div>
              <div className="info-card"><div className="d-flex gap-3"><i className="bi bi-phone fs-4" style={{ color: 'var(--brand-primary)' }} /><div><h6 className="fw-bold mb-0">Phone</h6><span>{c.phone}</span></div></div></div>
              <div className="info-card"><div className="d-flex gap-3"><i className="bi bi-geo-alt fs-4" style={{ color: 'var(--brand-primary)' }} /><div><h6 className="fw-bold mb-0">Address</h6><span>{c.address}</span></div></div></div>
              {c.mapEmbed && <div className="mt-1 ratio ratio-16x9 rounded overflow-hidden" dangerouslySetInnerHTML={{ __html: c.mapEmbed }} />}
            </div>
            <div className="col-lg-7">
              <div className="info-card">
                <h4 className="fw-bold mb-3">Send a Message</h4>
                <form onSubmit={submit} className="row g-3">
                  <div className="col-md-6"><label className="form-label required">Name</label><input required className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                  <div className="col-md-6"><label className="form-label required">Email</label><input required type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                  <div className="col-12"><label className="form-label">Subject</label><input className="form-control" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
                  <div className="col-12"><label className="form-label required">Message</label><textarea required rows={5} className="form-control" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
                  <div className="col-12"><button disabled={sending} className="btn btn-primary">{sending ? 'Sending...' : 'Send Message'}</button></div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
