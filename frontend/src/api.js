import { auth } from './store';
import router from './router';
import { demoRequest } from './demo';

const BASE = import.meta.env.VITE_API_URL || '/api';
export const DEMO = import.meta.env.VITE_DEMO === 'true';

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;

  let res, data;
  if (DEMO) {
    const r = await demoRequest(path, { method, body, headers });
    res = { status: r.status, ok: r.status < 400 };
    data = r.data;
  } else {
    try {
      res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch {
      throw new Error('Cannot reach the server. Is the backend running?');
    }
    data = await res.json().catch(() => ({}));
  }
  if (res.status === 401 && auth.token) {
    auth.clear();
    router.push({ name: 'auth' });
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  register: (fullName, email, password) =>
    request('/auth/register', { method: 'POST', body: { fullName, email, password } }),
  me: () => request('/auth/me'),

  account: () => request('/account'),
  transactions: () => request('/account/transactions'),
  deposit: (amount) => request('/account/deposit', { method: 'POST', body: { amount } }),

  partners: () => request('/partners'),
  partner: (id) => request(`/partners/${id}`),
  createPartner: (p) => request('/partners', { method: 'POST', body: p }),
  updatePartner: (id, p) => request(`/partners/${id}`, { method: 'PUT', body: p }),

  paymentConfig: () => request('/payments/config'),
  payments: (status) => request(`/payments${status ? `?status=${status}` : ''}`),
  createPayment: (p) => request('/payments', { method: 'POST', body: p }),
  payPayment: (id) => request(`/payments/${id}/pay`, { method: 'POST' }),
  rejectPayment: (id, reason) => request(`/payments/${id}/reject`, { method: 'POST', body: { reason } }),

  team: () => request('/team'),
  setRole: (id, role) => request(`/team/${id}/role`, { method: 'PATCH', body: { role } }),
};

export function money(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(Number(value));
}

export const shortDate = (d) =>
  d ? new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
export const dateTime = (d) =>
  new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
