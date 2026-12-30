import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('s3prz_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && window.location.pathname.startsWith('/admin') && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('s3prz_admin_token');
      window.location.href = '/admin/login';
    }
    return Promise.reject(err);
  }
);

export const fileUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  return path.startsWith('/') ? path : `/${path}`;
};

export const errMsg = (err) => err.response?.data?.message || err.message || 'Something went wrong';

export default api;
