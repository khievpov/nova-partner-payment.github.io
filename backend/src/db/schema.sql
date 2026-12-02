-- Partner payments app schema (PostgreSQL 13+)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Company staff who use the app. role: 'admin' can approve/pay and manage the team; 'staff' can request payments.
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'staff' CHECK (role IN ('admin','staff')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- The company's own bank account that partner payments are paid from.
CREATE TABLE IF NOT EXISTS company_accounts (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  account_number VARCHAR(30)  NOT NULL UNIQUE,
  currency       CHAR(3)      NOT NULL DEFAULT 'USD',
  balance        NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Business partners the company pays (suppliers, contractors, distributors…).
CREATE TABLE IF NOT EXISTS partners (
  id                  SERIAL PRIMARY KEY,
  name                VARCHAR(160) NOT NULL,
  contact_name        VARCHAR(120),
  email               VARCHAR(255),
  phone               VARCHAR(40),
  bank_name           VARCHAR(120) NOT NULL,
  bank_account_name   VARCHAR(160) NOT NULL,
  bank_account_number VARCHAR(40)  NOT NULL,
  active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_by          INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- A payment to a partner. Starts 'pending' and becomes 'paid' or 'rejected'.
CREATE TABLE IF NOT EXISTS payments (
  id            SERIAL PRIMARY KEY,
  partner_id    INTEGER NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  amount        NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency      CHAR(3) NOT NULL DEFAULT 'USD',
  invoice_ref   VARCHAR(60),
  description   VARCHAR(255),
  due_date      DATE,
  status        VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','rejected')),
  requested_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  decided_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  decided_at    TIMESTAMPTZ,
  reject_reason VARCHAR(255),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_status  ON payments(status, due_date);
CREATE INDEX IF NOT EXISTS idx_payments_partner ON payments(partner_id, created_at DESC);

-- Ledger of money moving in/out of the company account.
CREATE TABLE IF NOT EXISTS transactions (
  id            SERIAL PRIMARY KEY,
  account_id    INTEGER NOT NULL REFERENCES company_accounts(id) ON DELETE CASCADE,
  payment_id    INTEGER REFERENCES payments(id) ON DELETE SET NULL,
  type          VARCHAR(20) NOT NULL CHECK (type IN ('partner_payment','deposit')),
  amount        NUMERIC(14,2) NOT NULL,
  balance_after NUMERIC(14,2) NOT NULL,
  reference     VARCHAR(40) NOT NULL DEFAULT ('TX' || upper(substr(encode(gen_random_bytes(8),'hex'),1,12))),
  created_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tx_account ON transactions(account_id, created_at DESC);
