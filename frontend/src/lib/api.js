import axios from 'axios';

const rawApiUrl = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = rawApiUrl
  ? (/\/api$/i.test(rawApiUrl) ? rawApiUrl : `${rawApiUrl}/api`)
  : '/api';

const API_ORIGIN = rawApiUrl
  ? rawApiUrl.replace(/\/api$/i, '')
  : '';

const api = axios.create({ baseURL: API_BASE_URL });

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
  const value = String(path);
  if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:') || value.startsWith('blob:')) return value;
  const normalized = value.startsWith('/') ? value : `/${value}`;
  return API_ORIGIN ? `${API_ORIGIN}${normalized}` : normalized;
};

export const apiBaseUrl = API_BASE_URL;

export const errMsg = (err) => err.response?.data?.message || err.message || 'Something went wrong';

export default api;
