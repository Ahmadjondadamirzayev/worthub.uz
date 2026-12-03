/** Fetch wrapper: CSRF double-submit, credentials, Uzbek error messages. */
import { t } from './i18n';

const BASE = '/api';
const CSRF_COOKIE = 'wh_csrf_token';

function cookieValue(name) {
  const found = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : '';
}

async function ensureCsrf() {
  let token = cookieValue(CSRF_COOKIE);
  if (!token) {
    await fetch(`${BASE}/site/settings`, { credentials: 'include' });
    token = cookieValue(CSRF_COOKIE);
  }
  return token;
}

async function request(path, { method = 'GET', body, headers = {}, signal } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const finalHeaders = { ...headers };
  if (body !== undefined && !isForm) finalHeaders['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
    finalHeaders['X-CSRF-Token'] = await ensureCsrf();
  }
  const response = await fetch(`${BASE}${path}`, {
    method, headers: finalHeaders, credentials: 'include', signal,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
  let data = null;
  try { data = await response.json(); } catch { data = null; }
  if (!response.ok) {
    const error = new Error(data?.error || data?.errors?.[0] || t('states.error'));
    error.status = response.status;
    error.details = data?.errors;
    throw error;
  }
  return data;
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData }),
};

export default api;
