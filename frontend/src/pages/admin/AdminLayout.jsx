import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { fileUrl } from '../../lib/api';

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: 'speedometer2' },
  { to: '/admin/journals', label: 'Journal Management', icon: 'journal-text' },
  { to: '/admin/journal-sidebar', label: 'Journal Sidebar Management', icon: 'list-nested' },
  { to: '/admin/archives', label: 'Archives Management', icon: 'archive' },
  { to: '/admin/submissions', label: 'Submissions', icon: 'inbox' },
  { to: '/admin/reviewers', label: 'Reviewers', icon: 'person-check' },
  { to: '/admin/review-assignments', label: 'Review Assignments', icon: 'clipboard2-check' },
  { to: '/admin/editor-applications', label: 'Editor Applications', icon: 'person-plus' },
  { to: '/admin/settings', label: 'Site Settings', icon: 'gear' },
];

export default function AdminLayout() {
  const { settings } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const admin = JSON.parse(localStorage.getItem('s3prz_admin_user') || '{}');
  const logo = settings?.logo ? fileUrl(settings.logo) : '';

  const logout = () => {
    localStorage.removeItem('s3prz_admin_token');
    localStorage.removeItem('s3prz_admin_user');
    navigate('/admin/login');
  };

  return (
    <div className="admin-layout">
      {open && <div className="admin-sidebar-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`admin-sidebar ${open ? 'open' : ''}`}>
        <div className="admin-brand">
          {logo ? <img src={logo} alt="Logo" /> : <i className="bi bi-journal-text fs-4" />}
          <span className="text-truncate">JOURNAL MANAGEMENT</span>
        </div>
        <div className="nav flex-column">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
              <i className={`bi bi-${item.icon}`} /> {item.label}
            </NavLink>
          ))}
        </div>
        <div className="sidebar-footer">
          <Link to="/" onClick={() => setOpen(false)}><i className="bi bi-globe me-2" />View Website</Link>
          <button className="btn btn-sm btn-outline-light w-100" onClick={logout}><i className="bi bi-box-arrow-right me-1" />Logout</button>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-topbar">
          <div className="d-flex align-items-center gap-3">
            <button className="btn btn-sm btn-outline-secondary d-lg-none" onClick={() => setOpen(!open)}><i className="bi bi-list" /></button>
            <h6 className="mb-0">Admin Management Portal</h6>
          </div>
          <div className="d-flex align-items-center gap-3 small">
            <span className="text-muted d-none d-sm-inline">{admin.name || 'Administrator'}</span>
            <div className="admin-avatar rounded-circle d-flex align-items-center justify-content-center" style={{ width: 32, height: 32, fontWeight: 700, fontSize: '.8rem' }}>
              {(admin.name || 'A').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </div>
        <div className="admin-content"><Outlet /></div>
      </div>
    </div>
  );
}
