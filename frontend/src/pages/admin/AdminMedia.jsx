import React, { useEffect, useState } from 'react';
import api, { fileUrl, errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';

export default function AdminMedia() {
  const { notify } = useApp();
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);

  const load = () => api.get('/media').then((r) => setList(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const type = file.type.startsWith('image/') ? (file.name.toLowerCase().includes('cover') ? 'covers' : 'images') : 'documents';
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(`/media/upload?type=${type}`, fd);
      notify(res.data.message); load();
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete "${m.original_name}"?`)) return;
    try { await api.delete(`/media/${m.id}`); notify('Deleted'); load(); }
    catch (e) { notify(errMsg(e), 'error'); }
  };

  const filtered = list.filter((m) => filter === 'all' || (filter === 'images' ? m.mime_type?.startsWith('image/') : !m.mime_type?.startsWith('image/')));

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div><h4 className="fw-bold mb-0">Media Library</h4><p className="text-muted small mb-0">Upload and manage images, covers, PDFs and Word documents</p></div>
        <div className="d-flex gap-2">
          <select className="form-select form-select-sm" style={{ width: 140 }} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All Files</option><option value="images">Images</option><option value="docs">Documents</option></select>
          <label className="btn btn-primary btn-sm mb-0">{uploading ? 'Uploading...' : <><i className="bi bi-upload me-1" />Upload File</>}<input type="file" accept="image/*,.pdf,.doc,.docx" className="d-none" onChange={upload} disabled={uploading} /></label>
        </div>
      </div>
      <div className="admin-card">
        {filtered.length === 0 ? <p className="text-muted text-center py-4 mb-0">No media files yet. Upload an image or document to get started.</p> : (
          <div className="row g-3">
            {filtered.map((m) => (
              <div className="col-6 col-md-4 col-lg-3" key={m.id}>
                <div className="border rounded p-2 h-100 d-flex flex-column">
                  <div className="text-center mb-2 bg-light rounded d-flex align-items-center justify-content-center" style={{ height: 140, overflow: 'hidden', cursor: 'pointer' }} onClick={() => setPreview(m)}>
                    {m.mime_type?.startsWith('image/') ? <img src={fileUrl(m.file_path)} alt={m.alt_text || m.original_name} style={{ maxHeight: 140, maxWidth: '100%', objectFit: 'contain' }} /> : <div><i className="bi bi-file-earmark-text fs-1 text-muted" /><div className="small text-uppercase">{m.file_type}</div></div>}
                  </div>
                  <div className="small fw-semibold text-truncate" title={m.original_name}>{m.original_name}</div>
                  <div className="small text-muted">{(m.size_bytes / 1024).toFixed(0)} KB</div>
                  <div className="d-flex gap-1 mt-auto pt-2">
                    <button className="btn btn-sm btn-outline-primary flex-grow-1" onClick={() => { navigator.clipboard?.writeText(fileUrl(m.file_path)); notify('Path copied to clipboard'); }}><i className="bi bi-clipboard me-1" />Copy Path</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => remove(m)}><i className="bi bi-trash" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {preview && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.6)' }} role="dialog" onClick={() => setPreview(null)}>
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header"><h6 className="modal-title text-truncate">{preview.original_name}</h6><button className="btn-close" onClick={() => setPreview(null)} /></div>
              <div className="modal-body text-center">
                {preview.mime_type?.startsWith('image/') ? <img src={fileUrl(preview.file_path)} alt="" className="img-fluid" style={{ maxHeight: '65vh' }} /> : <a href={fileUrl(preview.file_path)} target="_blank" rel="noreferrer" className="btn btn-primary">Open Document</a>}
                <div className="small text-muted mt-3"><code>{fileUrl(preview.file_path)}</code></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
