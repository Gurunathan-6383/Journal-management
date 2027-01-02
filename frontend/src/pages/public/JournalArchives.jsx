import React, { useEffect, useMemo, useState } from 'react';
import api, { fileUrl } from '../../lib/api';

export default function JournalArchives({ journal }) {
  const [volumes, setVolumes] = useState([]);
  const [issues, setIssues] = useState([]);
  const [articles, setArticles] = useState([]);
  const [year, setYear] = useState(null);
  const [volumeId, setVolumeId] = useState(null);
  const [issueId, setIssueId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/archives/volumes', { params: { journal_id: journal.id } }),
      api.get('/archives/issues', { params: { journal_id: journal.id } }),
      api.get('/archives/articles', { params: { journal_id: journal.id } }),
    ]).then(([v, i, a]) => {
      setVolumes(v.data); setIssues(i.data); setArticles(a.data);
      if (v.data.length) {
        setYear(v.data[0].year);
        setVolumeId(v.data[0].id);
        const firstIssue = i.data.find((x) => x.volume_id === v.data[0].id);
        if (firstIssue) setIssueId(firstIssue.id);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, [journal.id]);

  const years = useMemo(() => [...new Set(volumes.map((v) => v.year))].sort((a, b) => b - a), [volumes]);
  const yearVolumes = volumes.filter((v) => !year || v.year === year);
  const volIssues = issues.filter((i) => i.volume_id === volumeId);
  const issueArticles = articles.filter((a) => a.issue_id === issueId);
  const selectedIssue = issues.find((i) => i.id === issueId);
  const selectedVolume = volumes.find((v) => v.id === volumeId);

  if (loading) return <div className="text-center py-5">Loading archives...</div>;

  if (volumes.length === 0) {
    return (
      <div>
        <h2 className="mb-3">Archives</h2>
        <div className="alert alert-info mb-0">No published volumes or issues are available for this journal yet.</div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-2">Archives</h2>
      <p className="text-muted">Browse published volumes, issues and articles of {journal.short_name || journal.full_name}.</p>

      {/* Year navigation */}
      <ul className="nav archive-year-tabs border-bottom mb-4">
        {years.map((y) => (
          <li className="nav-item" key={y}>
            <button className={`nav-link btn ${year === y ? 'active' : ''}`} onClick={() => {
              setYear(y);
              const firstVol = volumes.find((v) => v.year === y);
              setVolumeId(firstVol?.id || null);
              setIssueId(issues.find((i) => i.volume_id === firstVol?.id)?.id || null);
            }}>{y}</button>
          </li>
        ))}
      </ul>

      {/* Volumes */}
      <h5 className="fw-bold mb-3">Volumes ({year})</h5>
      <div className="row g-3 mb-4">
        {yearVolumes.map((v) => (
          <div className="col-md-6" key={v.id}>
            <div className={`volume-card h-100 ${volumeId === v.id ? 'selected' : ''}`} onClick={() => {
              setVolumeId(v.id);
              setIssueId(issues.find((i) => i.volume_id === v.id)?.id || null);
            }}>
              <div className="d-flex gap-3 align-items-start">
                {v.cover_image && <img loading="lazy" src={fileUrl(v.cover_image)} alt="Volume cover" style={{ width: 68, height: 92, objectFit: 'cover', borderRadius: 4 }} />}
                <div>
                  <span className="badge bg-light text-dark border mb-1">Volume {v.volume_number}</span>
                  <h6 className="fw-bold mb-1">{v.title || `Volume ${v.volume_number} (${v.year})`}</h6>
                  <p className="text-muted small mb-0">{issues.filter((i) => i.volume_id === v.id).length} issue(s) · {articles.filter((a) => a.volume_id === v.id).length} article(s)</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Issues */}
      {selectedVolume && (
        <>
          <h5 className="fw-bold mb-3">Issues of Volume {selectedVolume.volume_number}</h5>
          <div className="row g-3 mb-4">
            {volIssues.length === 0 && <div className="col-12 text-muted small">No issues in this volume.</div>}
            {volIssues.map((i) => (
              <div className="col-md-6" key={i.id}>
                <div className={`issue-card h-100 ${issueId === i.id ? 'border-primary' : ''}`} style={{ cursor: 'pointer', borderColor: issueId === i.id ? 'var(--brand-primary)' : '' }} onClick={() => setIssueId(i.id)}>
                  <div className="d-flex gap-3">
                    {i.cover_image && <img loading="lazy" src={fileUrl(i.cover_image)} alt="Issue cover" style={{ width: 58, height: 78, objectFit: 'cover', borderRadius: 4 }} />}
                    <div>
                      <div className="d-flex gap-2 align-items-center mb-1">
                        <span className="badge" style={{ background: 'var(--brand-primary)' }}>Issue {i.issue_number}</span>
                        {i.is_special ? <span className="badge bg-warning text-dark">Special Issue</span> : null}
                      </div>
                      <h6 className="fw-bold mb-1">{i.title || `Issue ${i.issue_number}`}</h6>
                      <small className="text-muted">{[i.month, i.year || selectedVolume.year].filter(Boolean).join(' ')}{i.publication_date ? ` · ${i.publication_date}` : ''}</small>
                      {i.description && <p className="text-muted small mt-2 mb-0">{i.description}</p>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Articles */}
      {selectedIssue && (
        <div>
          <h5 className="fw-bold mb-3">Articles in {selectedIssue.title || `Issue ${selectedIssue.issue_number}`} ({issueArticles.length})</h5>
          {issueArticles.length === 0 && <div className="alert alert-light border">No articles published in this issue yet.</div>}
          {issueArticles.map((a) => (
            <div className="article-row" key={a.id}>
              {a.article_code && <span className="meta-chip mb-2">{a.article_code}</span>}
              <h5 className="fw-bold">{a.title}</h5>
              <p className="mb-2 small fw-semibold">
                {(a.authors_list?.length ? a.authors_list.map((x) => x.author_name).join(', ') : a.author_names) || 'Authors not specified'}
              </p>
              {a.author_affiliations && <p className="text-muted small mb-2">{a.author_affiliations}</p>}
              {a.abstract && <p className="small mb-2" style={{ textAlign: 'justify' }}><strong>Abstract: </strong>{a.abstract}</p>}
              <div className="d-flex flex-wrap gap-2 align-items-center">
                {a.doi && <span className="meta-chip">DOI: {a.doi}</span>}
                {a.page_range && <span className="meta-chip">Pages: {a.page_range}</span>}
                {a.article_type && <span className="meta-chip">{a.article_type}</span>}
                {a.keywords && <span className="meta-chip">Keywords: {a.keywords}</span>}
                {a.pdf_path && a.download_allowed ? (
                  <a href={fileUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm ms-auto"><i className="bi bi-file-earmark-pdf me-1" />Download PDF</a>
                ) : a.pdf_path && <span className="text-muted small ms-auto">Download restricted</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
