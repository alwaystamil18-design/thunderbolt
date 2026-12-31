const API_BASE = '/api/v1';

let accessToken = localStorage.getItem('college_erp_token') || null;

export function setAccessToken(token) {
  accessToken = token;
  if (token) {
    localStorage.setItem('college_erp_token', token);
  } else {
    localStorage.removeItem('college_erp_token');
  }
}

export function getAccessToken() {
  return accessToken;
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const details = Array.isArray(json?.error?.details)
      ? json.error.details.map((d) => `${d.field}: ${d.message}`).join(' · ')
      : '';
    const baseMsg = json?.error?.message || `Request failed (${res.status})`;
    const message = details ? `${baseMsg} — ${details}` : baseMsg;
    const err = new Error(message);
    err.status = res.status;
    err.code = json?.error?.code;
    err.details = json?.error?.details;
    throw err;
  }

  return json;
}
