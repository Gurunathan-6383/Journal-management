import React, { useState } from 'react';
import api, { fileUrl, errMsg } from '../lib/api';
import { useApp } from '../context/AppContext';

export default function FileUpload({ value = '', onChange, type = 'images', accept = 'image/*', label = 'Upload File', allowLibrary = true }) {
  const { notify } = useApp();
  const [uploading, setUploading] = useState(false);
  const [picker, setPicker] = useState(false);
  const [media, setMedia] = useState([]);
  const isImage = accept.startsWith('image');

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(`/upload?type=${type}`, fd);
      onChange?.(res.data.file_path);
      notify('File uploaded');
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const openLibrary = async () => {
    try {
      const res = await api.get('/media');
      setMedia(res.data.filter((m) => (isImage ? m.mime_type?.startsWith('image/') : !m.mime_type?.startsWith('image/'))));
      setPicker(true);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center gap-2">
        <label className="btn btn-outline-primary btn-sm mb-0">
          <i className="bi bi-upload me-1" />{uploading ? 'Uploading...' : label}
          <input type="file" accept={accept} className="d-none" onChange={handleUpload} disabled={uploading} />
        </label>
        {allowLibrary && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={openLibrary}><i className="bi bi-images me-1" />Choose from Library</button>}
        {value && <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => onChange?.('')}><i className="bi bi-x-lg" /></button>}
      </div>
      {value && (
        <div className="mt-2">
          {isImage ? (
            <img src={fileUrl(value)} alt="Preview" style={{ maxHeight: 110, maxWidth: 180, objectFit: 'contain', border: '1px solid #e5ecea', borderRadius: 6, padding: 3 }} />
          ) : (
            <a href={fileUrl(value)} target="_blank" rel="noreferrer" className="small"><i className="bi bi-file-earmark me-1" />{value.split('/').pop()}</a>
          )}
        </div>
      )}
      {picker && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.5)' }} role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Media Library</h5><button className="btn-close" onClick={() => setPicker(false)} /></div>
              <div className="modal-body">
                {media.length === 0 ? <p className="text-muted">No files available.</p> : (
                  <div className="row g-3">
                    {media.map((m) => (
                      <div className="col-6 col-md-4" key={m.id} style={{ cursor: 'pointer' }} onClick={() => { onChange?.(m.file_path); setPicker(false); }}>
                        <div className="border rounded p-2 h-100">
                          {m.mime_type?.startsWith('image/') ? <img src={fileUrl(m.file_path)} alt={m.alt_text || m.original_name} className="img-fluid rounded" style={{ height: 120, width: '100%', objectFit: 'cover' }} /> : <div className="p-4 text-center"><i className="bi bi-file-earmark fs-2" /><div className="small text-truncate">{m.original_name}</div></div>}
                          <div className="small text-muted text-truncate mt-1">{m.original_name}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
