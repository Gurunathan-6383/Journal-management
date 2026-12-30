import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import api, { errMsg } from '../../lib/api';

export default function AdminLogin() {
  const { notify } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('s3prz_admin_token', res.data.token);
      localStorage.setItem('s3prz_admin_user', JSON.stringify(res.data.admin));
      notify('Welcome back!');
      navigate('/admin/dashboard');
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setLoading(false); }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="text-center mb-4">
          <div className="icon-box mx-auto mb-3" style={{ width: 60, height: 60, fontSize: '1.8rem' }}><i className="bi bi-shield-lock" /></div>
          <h3 className="fw-bold mb-1">Admin Portal</h3>
          <p className="text-muted small mb-0">S3-PRZ Journal Publishing Platform</p>
        </div>
        <form onSubmit={submit}>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input required type="email" className="form-control" placeholder="admin@s3prz.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="mb-4">
            <label className="form-label">Password</label>
            <input required type="password" className="form-control" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button disabled={loading} className="btn btn-primary w-100 py-2">{loading ? 'Signing in...' : 'Sign In'}</button>
        </form>
        <div className="text-center mt-3"><Link to="/" className="small">← Back to Website</Link></div>
      </div>
    </div>
  );
}
