const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { rows: [account] } = await pool.query(
      'SELECT id, name, account_number, currency, balance FROM company_accounts ORDER BY id LIMIT 1');
    if (!account) return res.status(404).json({ error: 'Company account is not set up. Run npm run db:migrate.' });
    res.json({ account });
  } catch (err) {
    next(err);
  }
});

// Ledger of the company account, newest first.
router.get('/transactions', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.id, t.type, t.amount, t.balance_after, t.reference, t.created_at,
              p.id AS payment_id, p.invoice_ref, pa.id AS partner_id, pa.name AS partner_name,
              u.full_name AS by_name
         FROM transactions t
         LEFT JOIN payments p ON p.id = t.payment_id
         LEFT JOIN partners pa ON pa.id = p.partner_id
         LEFT JOIN users u ON u.id = t.created_by
        ORDER BY t.created_at DESC
        LIMIT 100`);
    res.json({ transactions: rows });
  } catch (err) {
    next(err);
  }
});

// Admin adds money to the company account (demo stand-in for an incoming bank transfer).
router.post('/deposit', requireAdmin, async (req, res, next) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Amount must be greater than 0' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [account] } = await client.query(
      `UPDATE company_accounts SET balance = balance + $1
        WHERE id = (SELECT id FROM company_accounts ORDER BY id LIMIT 1)
        RETURNING id, name, account_number, currency, balance`, [amount.toFixed(2)]);
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, created_by)
       VALUES ($1, 'deposit', $2, $3, $4)`, [account.id, amount.toFixed(2), account.balance, req.user.id]);
    await client.query('COMMIT');
    res.json({ account });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
