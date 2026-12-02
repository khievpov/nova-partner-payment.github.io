# NOVA Partner Payments

A full-stack banking app for a company to **pay its business partners**, built from the 3-screen mockup
(splash → sign in / create account → payments dashboard with Pay Now and payment cards).

| Layer    | Tech |
|----------|------|
| Frontend | Vue 3 + Vue Router + Vite |
| Backend  | Node.js + Express, JWT auth, bcrypt password hashing |
| Database | PostgreSQL |

> **Branding:** the mockup used "ABA", which is a real bank's trademark, so the app uses the
> placeholder name **NOVA**. Change it in one place: `frontend/src/brand.js`.

## How it works

- **Partners** – suppliers, contractors, etc., with their bank details (bank, account name, account number) and contact info.
- **Payment requests** – any team member can request a payment to a partner (amount, invoice number, description, due date).
- **Approval (maker–checker)** – an **admin who did not create the request** must approve it. Approving = *Pay Now*:
  the company account is debited, the payment is marked paid and a ledger transaction is written, all in one database
  transaction with row locks (no double payments, balance can't go negative). Admins can also **reject** with a reason;
  staff can cancel their own pending request.
- **Company account** – one company bank account that payments come from. Admins can add funds (demo deposit).
- **History** – full ledger of the company account, plus payment history and totals per partner.
- **Team** – the first account created becomes admin; later sign-ups are staff. Admins promote/demote on the Team page
  (the app always keeps at least one admin).

Screens: Splash · Sign in / Create account · Payments dashboard · New payment · Partners · Partner detail · Add/Edit partner ·
Transaction history · Company account · Team.

## Requirements

- Node.js 18+ (20 or 22 recommended)
- PostgreSQL 13+

## Setup

### 1. Create the database

```bash
psql -U postgres -c "CREATE DATABASE bankapp;"
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # then edit DATABASE_URL, JWT_SECRET, COMPANY_NAME
npm run db:migrate          # creates the tables (src/db/schema.sql) and the company account
npm run db:seed             # optional demo data (see below)
npm run dev                 # API on http://localhost:4000
```

On Windows PowerShell use `copy .env.example .env` instead of `cp`.

**Demo logins** (after `db:seed`), password `password123` for both:

| Email | Role |
|-------|------|
| `admin@company.test` | Admin – approves and pays |
| `staff@company.test` | Staff – requests payments |

The seed adds $50,000 to the company account, 3 partners and 3 payment requests from the staff user.
Without seeding, the first account you create in the app becomes the admin.

### 3. Frontend (in a second terminal)

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

Vite forwards `/api` calls to the backend on port 4000. For production run `npm run build` and serve `frontend/dist/`;
set `VITE_API_URL` (e.g. `https://api.example.com/api`) at build time and `CORS_ORIGIN` on the backend.

## Environment variables (`backend/.env`)

| Name | Example | Purpose |
|------|---------|---------|
| `PORT` | `4000` | API port |
| `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/bankapp` | PostgreSQL connection |
| `JWT_SECRET` | long random string | Signs login tokens. **Change it.** |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `COMPANY_NAME` | `My Company Co., Ltd.` | Name of the company account |
| `STARTING_BALANCE` | `50000` | Opening balance used by `db:seed` |
| `REQUIRE_APPROVAL` | `true` | `true`: a different admin must approve. `false`: anyone signed in can pay directly |
| `ALLOWED_EMAIL_DOMAIN` | `mycompany.com` | Optional: only allow sign-ups with this work email domain |

## Database schema

```
users             id, full_name, email (unique), password_hash, role ('admin'|'staff'), created_at
company_accounts  id, name, account_number, currency, balance (>= 0), created_at
partners          id, name, contact_name, email, phone, bank_name, bank_account_name,
                  bank_account_number, active, created_by → users, created_at
payments          id, partner_id → partners, amount (> 0), currency, invoice_ref, description, due_date,
                  status ('pending'|'paid'|'rejected'), requested_by → users, decided_by → users,
                  decided_at, reject_reason, created_at
transactions      id, account_id → company_accounts, payment_id → payments, type ('partner_payment'|'deposit'),
                  amount, balance_after, reference, created_by → users, created_at
```

Full DDL: `backend/src/db/schema.sql`.

## API

All routes except `/api/auth/register`, `/api/auth/login` and `/api/health` need `Authorization: Bearer <token>`.

| Method | Path | Who | Description |
|--------|------|-----|-------------|
| POST | `/api/auth/register` | anyone | `{ fullName, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | signed in | Current user (with role) |
| GET | `/api/account` | signed in | Company account and balance |
| GET | `/api/account/transactions` | signed in | Ledger, newest first |
| POST | `/api/account/deposit` | admin | `{ amount }` add funds |
| GET | `/api/partners` | signed in | Partners with total paid / pending |
| POST | `/api/partners` | signed in | Add partner (`name`, `bank_name`, `bank_account_name`, `bank_account_number` required) |
| GET | `/api/partners/:id` | signed in | Partner + its payment history |
| PUT | `/api/partners/:id` | signed in | Update partner (incl. `active`) |
| GET | `/api/payments?status=pending\|paid\|rejected` | signed in | List payments (each has `can_decide` for the current user) |
| POST | `/api/payments` | signed in | `{ partnerId, amount, invoiceRef?, description?, dueDate? }` create request |
| POST | `/api/payments/:id/pay` | admin, not requester | Approve & pay. Errors: 403 not allowed, 409 already decided, 402 insufficient balance |
| POST | `/api/payments/:id/reject` | admin, or requester | `{ reason? }` reject / cancel |
| GET | `/api/team` | signed in | List users |
| PATCH | `/api/team/:id/role` | admin | `{ role: 'admin'|'staff' }` |

## Project structure

```
backend/
  src/server.js, src/app.js
  src/routes/              auth, account, partners, payments, team
  src/middleware/auth.js   JWT check + admin check
  src/db/                  pool.js, schema.sql, migrate.js, seed.js
frontend/
  src/brand.js             brand name (placeholder)
  src/views/               Splash, Auth, Dashboard, NewPayment, Partners, PartnerDetail,
                           PartnerForm, History, Account, Team
  src/components/          AppHeader, PaymentCard, StatusTag, AppIcon, BubbleBackdrop
  src/api.js, store.js, router.js
```

## Notes before going live

This is a working prototype: "paying" moves money inside the app's own ledger. To send real money you would connect
the Pay step to your bank's API or payment gateway, and add email verification, password reset, audit logging,
httpOnly-cookie sessions, and HTTPS everywhere.

## GitHub Pages

The frontend is built and pushed to the `gh-pages` branch on every push to `main`
(`.github/workflows/pages.yml`). In Settings → Pages, set Source to "Deploy from a branch", branch `gh-pages`, folder `/ (root)`. It is served at https://khievpov.github.io/nova-partner-payment.github.io/.

GitHub Pages only hosts static files, so the Express backend and PostgreSQL are **not** deployed there.
Host the backend somewhere else, then set the repository variable `VITE_API_URL`
(Settings → Secrets and variables → Actions → Variables), e.g. `https://api.example.com/api`, and
set `CORS_ORIGIN=https://khievpov.github.io` on the backend. Re-run the workflow to rebuild.
Until `VITE_API_URL` is set, the Pages build runs in **demo mode** (`VITE_DEMO=true`): a stand-in for the API
(`frontend/src/demo.js`) runs in the browser with the same sample data as `db:seed`, saved only in that browser's
localStorage. Sign in with `admin@company.test` or `staff@company.test` (password `password123`), or use the buttons on
the sign-in screen. To try demo mode locally: `VITE_DEMO=true npm run dev`.
