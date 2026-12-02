// Demo mode: an in-browser stand-in for the Express API, used when the app is built with VITE_DEMO=true
// (e.g. the GitHub Pages site, which has no backend). Data lives in this browser's localStorage only.
// It mirrors the backend's routes and response shapes so the views work unchanged.

const KEY = 'nova-demo-db-v1';
const DEMO_PASSWORD = 'password123';
export const DEMO_USERS = [
  { email: 'admin@company.test', role: 'admin', label: 'Admin' },
  { email: 'staff@company.test', role: 'staff', label: 'Staff' },
];

const now = () => new Date().toISOString();
const daysFromNow = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const ref = () => 'TX' + Math.random().toString(16).slice(2, 14).toUpperCase().padEnd(12, '0');
const money = (n) => Number(n).toFixed(2);

function seed() {
  const t = now();
  const db = {
    seq: { users: 2, partners: 3, payments: 3, transactions: 1 },
    users: [
      { id: 1, full_name: 'Finance Admin', email: 'admin@company.test', password: DEMO_PASSWORD, role: 'admin', created_at: t },
      { id: 2, full_name: 'Sales Staff', email: 'staff@company.test', password: DEMO_PASSWORD, role: 'staff', created_at: t },
    ],
    account: { id: 1, name: 'My Company Co., Ltd.', account_number: '000 123 456', currency: 'USD', balance: money(50000) },
    partners: [
      ['Mekong Logistics', 'Dara Sok', 'dara@mekong.test', '012 345 678', 'Partner Bank', 'MEKONG LOGISTICS CO LTD', '001 234 567'],
      ['Angkor Supplies', 'Sophea Chan', 'sophea@angkor.test', '015 222 333', 'Partner Bank', 'ANGKOR SUPPLIES', '002 345 678'],
      ['Sunrise Printing', 'Vuthy Lim', 'vuthy@sunrise.test', '017 888 999', 'City Bank', 'SUNRISE PRINTING', '9900 1122 33'],
    ].map(([name, contact_name, email, phone, bank_name, bank_account_name, bank_account_number], i) => ({
      id: i + 1, name, contact_name, email, phone, bank_name, bank_account_name, bank_account_number,
      active: true, created_by: 1, created_at: t,
    })),
    payments: [
      [1, 3500, 'INV-1001', 'Freight services – November', 5],
      [2, 650, 'INV-2044', 'Office supplies', 10],
      [3, 480, 'INV-0310', 'Brochure printing', 14],
    ].map(([partner_id, amount, invoice_ref, description, days], i) => ({
      id: i + 1, partner_id, amount: money(amount), currency: 'USD', invoice_ref, description,
      due_date: daysFromNow(days), status: 'pending', requested_by: 2, decided_by: null, decided_at: null,
      reject_reason: null, created_at: t,
    })),
    transactions: [
      { id: 1, payment_id: null, type: 'deposit', amount: money(50000), balance_after: money(50000), reference: ref(), created_by: 1, created_at: t },
    ],
  };
  return db;
}

function load() {
  try {
    const db = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (db) return db;
  } catch {}
  return seed();
}
function save(db) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {}
}
export function resetDemo() {
  try { localStorage.removeItem(KEY); } catch {}
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

const publicUser = ({ password, ...u }) => u;
const userName = (db, id) => db.users.find((u) => u.id === id)?.full_name || null;

function paymentView(db, p, user) {
  const pa = db.partners.find((x) => x.id === p.partner_id) || {};
  const view = {
    ...p,
    partner_name: pa.name, bank_name: pa.bank_name, bank_account_name: pa.bank_account_name,
    bank_account_number: pa.bank_account_number,
    requested_by_name: userName(db, p.requested_by), decided_by_name: userName(db, p.decided_by),
  };
  if (user) view.can_decide = !decisionBlocker(user, p);
  return view;
}

function decisionBlocker(user, payment) {
  if (user.role !== 'admin') return 'Only an admin can approve partner payments';
  if (payment.requested_by === user.id) return 'You cannot approve a payment you requested. Ask another admin.';
  return null;
}

const PARTNER_FIELDS = ['name', 'contact_name', 'email', 'phone', 'bank_name', 'bank_account_name', 'bank_account_number'];
const PARTNER_REQUIRED = { name: 'Partner name', bank_name: 'Bank name', bank_account_name: 'Account name', bank_account_number: 'Account number' };
function readPartner(body) {
  const data = {};
  for (const f of PARTNER_FIELDS) data[f] = body[f] == null ? null : String(body[f]).trim() || null;
  for (const [f, label] of Object.entries(PARTNER_REQUIRED)) if (!data[f]) fail(400, `${label} is required`);
  return data;
}

const token = (user) => `demo.${user.id}`;
function currentUser(db, headers) {
  const m = /^Bearer demo\.(\d+)$/.exec(headers.Authorization || '');
  const user = m && db.users.find((u) => u.id === Number(m[1]));
  if (!user) fail(401, 'Please sign in again');
  return user;
}

// Route table: [method, pattern, handler(ctx)]
const routes = [
  ['POST', /^\/auth\/login$/, ({ db, body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === email);
    if (!user || user.password !== String(body.password || '')) fail(401, 'Incorrect email or password');
    return { token: token(user), user: publicUser(user) };
  }],
  ['POST', /^\/auth\/register$/, ({ db, body }) => {
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!fullName) fail(400, 'Full name is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email');
    if (password.length < 8) fail(400, 'Password must be at least 8 characters');
    if (db.users.some((u) => u.email === email)) fail(409, 'An account with this email already exists');
    const user = { id: ++db.seq.users, full_name: fullName, email, password, role: 'staff', created_at: now() };
    db.users.push(user);
    return { token: token(user), user: publicUser(user) };
  }],
  ['GET', /^\/auth\/me$/, ({ user }) => ({ user: publicUser(user) }), true],

  ['GET', /^\/account$/, ({ db }) => ({ account: db.account }), true],
  ['GET', /^\/account\/transactions$/, ({ db }) => ({
    transactions: [...db.transactions].reverse().slice(0, 100).map((t) => {
      const p = db.payments.find((x) => x.id === t.payment_id);
      const pa = p && db.partners.find((x) => x.id === p.partner_id);
      return { ...t, payment_id: p?.id ?? null, invoice_ref: p?.invoice_ref ?? null, partner_id: pa?.id ?? null,
        partner_name: pa?.name ?? null, by_name: userName(db, t.created_by) };
    }),
  }), true],
  ['POST', /^\/account\/deposit$/, ({ db, body, user }) => {
    if (user.role !== 'admin') fail(403, 'Admins only');
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) fail(400, 'Amount must be greater than 0');
    db.account.balance = money(Number(db.account.balance) + amount);
    db.transactions.push({ id: ++db.seq.transactions, payment_id: null, type: 'deposit', amount: money(amount),
      balance_after: db.account.balance, reference: ref(), created_by: user.id, created_at: now() });
    return { account: db.account };
  }, true],

  ['GET', /^\/partners$/, ({ db, query }) => ({
    partners: db.partners.filter((pa) => pa.active || query.get('all') === '1')
      .map((pa) => {
        const ps = db.payments.filter((p) => p.partner_id === pa.id);
        const sum = (s) => money(ps.filter((p) => p.status === s).reduce((a, p) => a + Number(p.amount), 0));
        return { ...pa, total_paid: sum('paid'), total_pending: sum('pending'),
          pending_count: ps.filter((p) => p.status === 'pending').length };
      })
      .sort((a, b) => a.name.localeCompare(b.name)),
  }), true],
  ['GET', /^\/partners\/(\d+)$/, ({ db, params }) => {
    const partner = db.partners.find((p) => p.id === Number(params[0]));
    if (!partner) fail(404, 'Partner not found');
    const payments = db.payments.filter((p) => p.partner_id === partner.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
      .map((p) => paymentView(db, p));
    return { partner, payments };
  }, true],
  ['POST', /^\/partners$/, ({ db, body, user }) => {
    const partner = { id: ++db.seq.partners, ...readPartner(body), active: true, created_by: user.id, created_at: now() };
    db.partners.push(partner);
    return { partner };
  }, true],
  ['PUT', /^\/partners\/(\d+)$/, ({ db, body, params }) => {
    const partner = db.partners.find((p) => p.id === Number(params[0]));
    if (!partner) fail(404, 'Partner not found');
    Object.assign(partner, readPartner(body), { active: body.active === undefined ? true : !!body.active });
    return { partner };
  }, true],

  ['GET', /^\/payments\/config$/, () => ({ requireApproval: true }), true],
  ['GET', /^\/payments$/, ({ db, query, user }) => {
    const status = query.get('status');
    const rank = (p) => (p.status === 'pending' ? 0 : 1);
    return {
      payments: db.payments.filter((p) => !['pending', 'paid', 'rejected'].includes(status) || p.status === status)
        .sort((a, b) => rank(a) - rank(b) || (a.due_date || '9999').localeCompare(b.due_date || '9999')
          || b.created_at.localeCompare(a.created_at))
        .slice(0, 200).map((p) => paymentView(db, p, user)),
    };
  }, true],
  ['GET', /^\/payments\/(\d+)$/, ({ db, params, user }) => {
    const p = db.payments.find((x) => x.id === Number(params[0]));
    if (!p) fail(404, 'Payment not found');
    return { payment: paymentView(db, p, user) };
  }, true],
  ['POST', /^\/payments$/, ({ db, body, user }) => {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) fail(400, 'Amount must be greater than 0');
    const partner = db.partners.find((p) => p.id === Number(body.partnerId));
    if (!partner) fail(400, 'Choose a partner');
    if (!partner.active) fail(400, 'This partner is inactive');
    const p = { id: ++db.seq.payments, partner_id: partner.id, amount: money(amount), currency: 'USD',
      invoice_ref: body.invoiceRef || null, description: body.description || null, due_date: body.dueDate || null,
      status: 'pending', requested_by: user.id, decided_by: null, decided_at: null, reject_reason: null, created_at: now() };
    db.payments.push(p);
    return { payment: paymentView(db, p, user) };
  }, true],
  ['POST', /^\/payments\/(\d+)\/pay$/, ({ db, params, user }) => {
    const p = db.payments.find((x) => x.id === Number(params[0]));
    if (!p) fail(404, 'Payment not found');
    if (p.status !== 'pending') fail(409, `This payment is already ${p.status}`);
    const blocker = decisionBlocker(user, p);
    if (blocker) fail(403, blocker);
    if (Number(db.account.balance) < Number(p.amount)) fail(402, 'Insufficient company balance');
    db.account.balance = money(Number(db.account.balance) - Number(p.amount));
    Object.assign(p, { status: 'paid', decided_by: user.id, decided_at: now() });
    const transaction = { id: ++db.seq.transactions, payment_id: p.id, type: 'partner_payment', amount: money(-p.amount),
      balance_after: db.account.balance, reference: ref(), created_by: user.id, created_at: now() };
    db.transactions.push(transaction);
    return { payment: { ...paymentView(db, p), can_decide: false }, account: db.account, transaction };
  }, true],
  ['POST', /^\/payments\/(\d+)\/reject$/, ({ db, params, body, user }) => {
    const p = db.payments.find((x) => x.id === Number(params[0]));
    if (!p) fail(404, 'Payment not found');
    if (p.status !== 'pending') fail(409, `This payment is already ${p.status}`);
    const blocker = p.requested_by === user.id ? null : decisionBlocker(user, p);
    if (blocker) fail(403, blocker);
    Object.assign(p, { status: 'rejected', decided_by: user.id, decided_at: now(),
      reject_reason: String(body.reason || '').trim().slice(0, 255) || null });
    return { payment: { ...paymentView(db, p), can_decide: false } };
  }, true],

  ['GET', /^\/team$/, ({ db }) => ({ users: db.users.map(publicUser) }), true],
  ['PATCH', /^\/team\/(\d+)\/role$/, ({ db, params, body, user }) => {
    if (user.role !== 'admin') fail(403, 'Admins only');
    if (!['admin', 'staff'].includes(body.role)) fail(400, 'Role must be admin or staff');
    const target = db.users.find((u) => u.id === Number(params[0]));
    if (!target) fail(404, 'User not found');
    if (body.role === 'staff' && !db.users.some((u) => u.role === 'admin' && u.id !== target.id)) {
      fail(400, 'There must be at least one admin');
    }
    target.role = body.role;
    return { user: publicUser(target) };
  }, true],
];

// Same contract as fetch-then-json in api.js: resolves { status, data }.
export async function demoRequest(path, { method = 'GET', body, headers = {} } = {}) {
  await new Promise((r) => setTimeout(r, 150)); // feel like a network call
  const url = new URL(path, 'http://demo');
  const db = load();
  for (const [m, re, handler, needsAuth] of routes) {
    const match = m === method && re.exec(url.pathname);
    if (!match) continue;
    try {
      const user = needsAuth ? currentUser(db, headers) : null;
      const data = handler({ db, body: body || {}, params: match.slice(1), query: url.searchParams, user });
      save(db);
      return { status: method === 'POST' && /\/(register|partners|payments)$/.test(url.pathname) ? 201 : 200, data };
    } catch (err) {
      if (err instanceof HttpError) return { status: err.status, data: { error: err.message } };
      throw err;
    }
  }
  return { status: 404, data: { error: 'Not found' } };
}
