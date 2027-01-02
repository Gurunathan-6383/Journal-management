import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import api, { fileUrl } from '../lib/api';

export default function PublicFooter() {
  const { settings } = useApp();
  const [journals, setJournals] = useState([]);
  useEffect(() => { api.get('/journals').then((r) => setJournals(r.data)).catch(() => {}); }, []);

  const f = settings?.footer || {};
  const c = settings?.contact || {};
  const logo = settings?.logo ? fileUrl(settings.logo) : '';
  const social = f.social || {};
  const emails = (Array.isArray(c.emails) ? c.emails : (c.email ? [c.email] : [])).map((v) => String(v || '').trim()).filter(Boolean);
  const phones = (Array.isArray(c.phones) ? c.phones : (c.phone ? [c.phone] : [])).map((v) => String(v || '').trim()).filter(Boolean);
  const telHref = (p) => `tel:${String(p).replace(/[^+\d]/g, '')}`;

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="row gy-4 gx-lg-5 align-items-start">
          <div className="col-lg-4 col-md-6">
            <Link to="/" className="d-inline-flex align-items-center gap-2 mb-3">
              {logo ? <img loading="lazy" src={logo} alt="Logo" style={{ maxHeight: 46, background: '#fff', padding: 3, borderRadius: 4 }} /> : <i className="bi bi-journal-text fs-2" />}
              <span className="fw-bold fs-5 text-white">{settings?.siteName || 'S3-PRZ Publications'}</span>
            </Link>
            <p style={{ opacity: .9, lineHeight: 1.75, marginBottom: 0, maxWidth: 360 }}>{f.aboutText}</p>
            <div className="d-flex gap-2 mt-3 flex-wrap">
              {Object.entries(social).filter(([, v]) => v).map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-light rounded-circle" style={{ width: 34, height: 34, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 0 }}>
                  <i className={`bi bi-${name}`} />
                </a>
              ))}
            </div>
          </div>
          <div className="col-lg-2 col-md-6">
            <h5>Authors</h5>
            {(f.links?.authors || []).map((l, i) => <Link key={i} to={l.url}>{l.label}</Link>)}
            <Link to="/submission">Submit Manuscript</Link>
            <Link to="/join-editor">Join as Editor</Link>
          </div>
          <div className="col-lg-4 col-md-12">
            <h5>Contact</h5>
            {emails.map((email, i) => (
              <div className="footer-contact-row" key={`email-${i}-${email}`}>
                <span className="footer-contact-icon"><i className="bi bi-envelope" aria-hidden="true" /></span>
                <span className="footer-contact-text"><a href={`mailto:${email}`}>{email}</a></span>
              </div>
            ))}
            {phones.map((phone, i) => (
              <div className="footer-contact-row" key={`phone-${i}-${phone}`}>
                <span className="footer-contact-icon"><i className="bi bi-telephone" aria-hidden="true" /></span>
                <span className="footer-contact-text"><a href={telHref(phone)}>{phone}</a></span>
              </div>
            ))}
            {String(c.address || '').trim() && (
              <div className="footer-contact-row">
                <span className="footer-contact-icon"><i className="bi bi-geo-alt" aria-hidden="true" /></span>
                <span className="footer-contact-text" style={{ whiteSpace: 'pre-line' }}>{String(c.address).trim()}</span>
              </div>
            )}
          </div>
        </div>
        <div className="footer-bottom d-flex flex-wrap justify-content-between gap-2">
          <span>{f.copyright || `© ${new Date().getFullYear()} ${settings?.siteName || 'S3-PRZ Publications'}. All rights reserved.`}</span>
          <span>Powered by S3-PRZ Publishing Platform</span>
        </div>
      </div>
    </footer>
  );
}
