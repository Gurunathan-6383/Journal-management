import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/dashboard').then((r) => setData(r.data)).catch(() => {}); }, []);

  const s = data?.stats || {};
  const cards = [
    { label: 'Total Journals', value: s.totalJournals, icon: 'journal-text', to: '/admin/journals', color: '#0a6b5b' },
    { label: 'Active Journals', value: s.activeJournals, icon: 'check-circle', to: '/admin/journals', color: '#0f766e' },
    { label: 'Volumes', value: s.totalVolumes, icon: 'folder', to: '/admin/volumes', color: '#2563eb' },
    { label: 'Issues', value: s.totalIssues, icon: 'files', to: '/admin/issues', color: '#7c3aed' },
    { label: 'Articles', value: s.totalArticles, icon: 'file-earmark-text', to: '/admin/articles', color: '#d97706' },
    { label: 'Pending Submissions', value: s.pendingSubmissions, icon: 'inbox', to: '/admin/submissions', color: '#dc2626' },
    { label: 'Pending Editor Applications', value: s.pendingEditorApplications, icon: 'person-plus', to: '/admin/editor-applications', color: '#0891b2' },
    { label: 'New Messages', value: s.unreadMessages, icon: 'envelope', to: '/admin/contact-messages', color: '#4f46e5' },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div><h4 className="fw-bold mb-0">Dashboard</h4><p className="text-muted small mb-0">Overview of your publishing platform</p></div>
        <Link to="/admin/journals/add" className="btn btn-primary btn-sm"><i className="bi bi-plus-lg me-1" />Add New Journal</Link>
      </div>
      <div className="row g-3 mb-4">
        {cards.map((c) => (
          <div className="col-xl-3 col-lg-4 col-md-6" key={c.label}>
            <Link to={c.to} className="text-decoration-none">
              <div className="stat-card h-100">
                <div className="stat-icon" style={{ background: `${c.color}18`, color: c.color }}><i className={`bi bi-${c.icon}`} /></div>
                <div><div className="text-muted small">{c.label}</div><div className="fs-3 fw-bold" style={{ color: 'var(--brand-text)' }}>{c.value ?? '—'}</div></div>
              </div>
            </Link>
          </div>
        ))}
      </div>
      <div className="row g-3">
        <div className="col-lg-7">
          <div className="admin-card h-100">
            <h6 className="fw-bold mb-3">Recent Activities</h6>
            {(data?.recentActivities || []).length === 0 ? <p className="text-muted small mb-0">No activity recorded yet.</p> : (
              <div className="list-group list-group-flush">
                {data.recentActivities.map((a) => (
                  <div className="list-group-item px-0 py-2 small" key={a.id}>
                    <i className="bi bi-activity me-2" style={{ color: 'var(--brand-primary)' }} />
                    <strong>{a.action}</strong> {a.details && <span className="text-muted">— {a.details}</span>}
                    <div className="text-muted" style={{ fontSize: '.78rem' }}>{a.admin_name || 'System'} · {a.created_at}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="admin-card h-100">
            <h6 className="fw-bold mb-3">Recent Submissions</h6>
            {(data?.recentSubmissions || []).length === 0 ? <p className="text-muted small mb-0">No submissions yet.</p> : (
              <div className="list-group list-group-flush">
                {data.recentSubmissions.map((s) => (
                  <Link to="/admin/submissions" className="list-group-item list-group-item-action px-0 py-2 small" key={s.id}>
                    <div className="fw-semibold">{s.article_title}</div>
                    <div className="text-muted"><span className="meta-chip">{s.reference_number}</span> {s.author_name} · <span className="badge bg-secondary">{s.status}</span></div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
