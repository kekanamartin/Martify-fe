/**
 * HTTP client for the Martify API (backend/). Adds the session token, turns error
 * responses into Error objects with `status` and `fields`, and keeps every call in
 * one place. In development Vite proxies /api and /files to http://localhost:4000.
 */

export const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1';
const TOKEN_KEY = 'mf.token';

export const session = {
  get token() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* private mode: session lasts for this tab only */
    }
    window.dispatchEvent(new CustomEvent('mf:session', { detail: { signedIn: Boolean(token) } }));
  },
};

/** Builds a query string, dropping empty values. */
export function qs(params = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || v === false) continue;
    sp.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

async function request(method, path, body, { form } = {}) {
  const headers = { Accept: 'application/json' };
  const token = session.token;
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body: payload });
  } catch {
    throw Object.assign(new Error('We could not reach Martify. Check your connection and try again.'), { status: 0 });
  }
  // 304 means "use your cached copy", but the browser handed us no body. Ask again, skipping the cache, so the page gets real data.
  if (res.status === 304) {
    try {
      res = await fetch(`${API_BASE}${path}`, { method, headers, body: payload, cache: 'reload' });
    } catch {
      throw Object.assign(new Error('We could not reach Martify. Check your connection and try again.'), { status: 0 });
    }
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) session.set(null);
    const err = new Error(data?.error?.message ?? `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.error?.code;
    err.fields = data?.error?.details?.fields ?? {};
    throw err;
  }
  return data;
}

export const http = {
  get: (path, params) => request('GET', `${path}${qs(params)}`),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
  upload: (path, form, method = 'POST') => request(method, path, undefined, { form }),
};
