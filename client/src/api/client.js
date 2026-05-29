function getCsrfToken() {
  const match = document.cookie.match(/x-csrf-token=([^;]+)/);
  if (!match) return '';
  // csrf-csrf stores "token|hash" in the cookie; only the token is sent as the header
  return decodeURIComponent(match[1]).split('|')[0];
}

async function request(method, url, body) {
  const headers = { 'Content-Type': 'application/json' };
  const csrfToken = getCsrfToken();
  if (csrfToken) headers['x-csrf-token'] = csrfToken;

  const opts = { method, credentials: 'include', headers };
  if (body !== undefined) opts.body = JSON.stringify(body);

  const res = await fetch(url, opts);
  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(json.error?.message || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return json.data;
}

export const api = {
  get: url => request('GET', url),
  post: (url, body) => request('POST', url, body),
  put: (url, body) => request('PUT', url, body),
  delete: url => request('DELETE', url),
};
