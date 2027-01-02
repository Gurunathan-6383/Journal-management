import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { fileUrl } from '../lib/api';
import api from '../lib/api';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/journals', label: 'Journals' },
  { to: '/submission', label: 'Submission' },
  { to: '/join-editor', label: 'Join as Editor' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicHeader() {
  const { settings } = useApp();
  const [expanded, setExpanded] = useState(false);
  const [journals, setJournals] = useState([]);

  useEffect(() => {
    api.get('/journals').then((r) => setJournals(r.data)).catch(() => {});
  }, []);

  const top = settings?.topBar || {};
  const logo = settings?.logo ? fileUrl(settings.logo) : '';

  return (
    <>
      <div className="topbar">
        <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex flex-wrap gap-3 align-items-center">
            {top.email && <span><i className="bi bi-envelope me-1" /><a href={`mailto:${top.email}`}>{top.email}</a></span>}
            {top.phone && <span><i className="bi bi-phone me-1" /><a href={`tel:${top.phone}`}>{top.phone}</a></span>}
          </div>

        </div>
      </div>
      <nav className="navbar navbar-expand-lg main-nav py-2">
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center gap-2" to="/" onClick={() => setExpanded(false)}>
            {logo ? <img loading="lazy" src={logo} alt={settings?.siteName || 'Logo'} /> : (
              <span className="fw-bold d-flex align-items-center gap-2" style={{ color: 'var(--brand-primary)' }}>
                <i className="bi bi-journal-text fs-3" /> {settings?.siteName || 'S3-PRZ Publications'}
              </span>
            )}
          </Link>
          <button className="navbar-toggler" type="button" onClick={() => setExpanded(!expanded)} aria-label="Toggle navigation">
            <i className="bi bi-list fs-4" />
          </button>
          <div className={`collapse navbar-collapse ${expanded ? 'show' : ''}`}>
            <ul className="navbar-nav align-items-lg-center public-nav-links">
              {NAV_LINKS.map((item) => (
                <li className="nav-item" key={item.to}>
                  <NavLink to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setExpanded(false)}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            {journals.length > 0 && (
              <div className="nav-item dropdown ms-lg-3 public-nav-cta">
                <button className="btn btn-primary btn-sm dropdown-toggle" data-bs-toggle="dropdown">Submit Article</button>
                <ul className="dropdown-menu dropdown-menu-end">
                  {journals.map((j) => <li key={j.id}><Link className="dropdown-item" to={`/journals/${j.slug}/submit-article`}>{j.short_name || j.full_name}</Link></li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
