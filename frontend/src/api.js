export const DEMO = import.meta.env.VITE_DEMO === 'true';
const BASE = import.meta.env.VITE_API_URL || '';
const KEY = 'ltic-token';

export const getToken = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const setToken = (t) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* storage unavailable */ } };

const fail = (status, message) => Object.assign(new Error(message), { status });

export async function api(path, { method = 'GET', body, form } = {}) {
  if (DEMO) {
    const demo = await import('./demo.js');
    return demo.handle(method, path, body, form, getToken());
  }
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(BASE + '/api' + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw fail(0, 'Serveur injoignable. Vérifiez que le backend est démarré.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('ltic:logout'));
    throw fail(res.status, data?.message || 'Erreur inattendue');
  }
  return data;
}

export async function download(doc) {
  if (DEMO) {
    const blob = new Blob([`Document de démonstration : ${doc.name}\n`], { type: 'text/plain' });
    return save(blob, doc.name);
  }
  const res = await fetch(`${BASE}/api/documents/${doc._id}/download`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) throw fail(res.status, 'Téléchargement impossible');
  save(await res.blob(), doc.name);
}

function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
