import axios from 'axios';

const rawApiUrl = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = rawApiUrl
  ? (/\/api$/i.test(rawApiUrl) ? rawApiUrl : `${rawApiUrl}/api`)
  : '/api';

const API_ORIGIN = rawApiUrl
  ? rawApiUrl.replace(/\/api$/i, '')
  : '';

const api = axios.create({ baseURL: API_BASE_URL });

// Lightweight GET cache (in-memory) to reduce duplicate requests during navigation.
// Mutations clear cache to avoid stale admin/public data after updates.
const GET_CACHE_TTL_MS = 30000;
const getCache = new Map(); // key -> { ts, promise, data }
const inflight = new Map(); // key -> promise

function stableParams(params) {
  if (!params || typeof params !== 'object') return '';
  const keys = Object.keys(params).sort();
  return JSON.stringify(keys.map((k) => [k, params[k]]));
}
function cacheKey(config) {
  const url = String(config?.url || '');
  return `${url}?${stableParams(config?.params)}`;
}
function clearGetCache() {
  getCache.clear();
  inflight.clear();
}

const originalGet = api.get.bind(api);
api.get = (url, config = {}) => {
  // Never cache authenticated or auth-related requests to avoid cross-session leaks.
  if (localStorage.getItem('s3prz_admin_token') || /^\/auth(\/|$)/i.test(String(url))) {
    return originalGet(url, config);
  }
  const key = cacheKey({ url, params: config.params });
  const now = Date.now();
  const cached = getCache.get(key);
  if (cached && (now - cached.ts) < GET_CACHE_TTL_MS && cached.data) {
    return Promise.resolve(cached.data);
  }
  if (inflight.has(key)) return inflight.get(key);

  const p = originalGet(url, config)
    .then((res) => {
      getCache.set(key, { ts: Date.now(), data: res });
      inflight.delete(key);
      return res;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });
  inflight.set(key, p);
  return p;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('s3prz_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const method = String(config.method || 'get').toLowerCase();
  if (method !== 'get') {
    // Any mutation may change server state; clear stale GET cache.
    clearGetCache();
  }
  return config;
});

api.interceptors.response.use(
  (res) => {
    const method = String(res?.config?.method || 'get').toLowerCase();
    if (method !== 'get') clearGetCache();
    return res;
  },
  (err) => {
    const method = String(err?.config?.method || 'get').toLowerCase();
    if (method !== 'get') clearGetCache();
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
export const invalidateApiCache = clearGetCache;

export const errMsg = (err) => err.response?.data?.message || err.message || 'Something went wrong';

export default api;
