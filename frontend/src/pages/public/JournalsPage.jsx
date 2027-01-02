import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { fileUrl } from '../../lib/api';

export default function JournalsPage() {
  const [journals, setJournals] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/journals').then((r) => setJournals(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => journals.filter((j) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return `${j.full_name} ${j.short_name} ${j.subject_area || ''} ${j.short_description || ''} ${j.issn_print || ''} ${j.issn_online || ''}`.toLowerCase().includes(q);
  }), [journals, query]);

  return (
    <>
      <section className="py-5" style={{ background: 'linear-gradient(120deg,#00193d,var(--brand-primary))', color: '#fff' }}>
        <div className="container py-3">
          <span className="kicker text-light opacity-75">Publications</span>
          <h1 className="display-6 fw-bold">Our Journals</h1>
          <p className="lead mb-0 opacity-90">Browse our peer-reviewed, open-access academic journals.</p>
        </div>
      </section>
      <section className="site-section">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div className="soft-badge">{filtered.length} journal(s)</div>
            <input className="form-control" style={{ maxWidth: 360 }} placeholder="Search journals..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {loading && <div className="text-muted">Loading journals...</div>}
          {!loading && filtered.length === 0 && <div className="alert alert-light border">No journals found.</div>}
          <div className="row g-4">
            {filtered.map((j) => (
              <div className="col-md-6 col-lg-4" key={j.id}>
                <div className="card journal-card h-100">
                  {j.cover_image ? (
                    <img loading="lazy" className="card-img-top" style={{ height: 210, objectFit: 'cover' }} src={fileUrl(j.cover_image)} alt={j.full_name} />
                  ) : (
                    <div className="journal-card-cover d-flex align-items-center justify-content-center">
                      <i className="bi bi-journal-bookmark display-3 text-white opacity-50" />
                    </div>
                  )}
                  <div className="card-body d-flex flex-column">
                    <div className="d-flex gap-2 flex-wrap mb-2">
                      <span className="badge text-bg-light border">{j.short_name || 'Journal'}</span>
                      {j.open_access_status ? <span className="badge text-bg-primary-subtle text-primary border border-success-subtle">Open Access</span> : null}
                    </div>
                    <h5 className="fw-bold">{j.full_name}</h5>
                    <p className="text-muted small flex-grow-1">{j.short_description || 'Peer-reviewed academic journal.'}</p>
                    <div className="small text-muted mb-3">
                      {j.issn_print && <div>ISSN (Print): {j.issn_print}</div>}
                      {j.issn_online && <div>ISSN (Online): {j.issn_online}</div>}
                    </div>
                    <Link to={`/journals/${j.slug}`} className="btn btn-primary">View Journal</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
