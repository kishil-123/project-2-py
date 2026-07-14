// Central low-level HTTP client. Every API module builds on top of this
// so we only have one place that knows about base URLs, credentials and
// error shapes.
export const BASE = 'http://localhost:5000/api';

async function parseResponse(res) {
  let data = null;
  try {
    data = await res.json();
  } catch {
    // no JSON body (e.g. 204)
  }
  if (!res.ok) {
    const message = (data && (data.error || data.message)) || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

// JSON request (most endpoints)
export async function requestJSON(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return parseResponse(res);
}

// multipart/form-data request (file uploads: campaign photos, certificates)
export async function requestForm(path, { method = 'POST', formData } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    body: formData,
  });
  return parseResponse(res);
}

// Resolve a relative /uploads/... path returned by the API into a full URL.
export function resolveUploadUrl(path) {
  if (!path) return path;
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path}`;
}
