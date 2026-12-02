const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

router.get('/me', async (req, res, next) => {
  try {
    const { rows: [account] } = await pool.query(
      'SELECT id, account_number, currency, balance FROM accounts WHERE user_id = $1 ORDER BY id LIMIT 1',
      [req.userId]
    );
    if (!account) return res.status(404).json({ error: 'No account found' });
    res.json({ account });
  } catch (err) {
    next(err);
  }
});

router.get('/me/transactions', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.id, t.type, t.amount, t.balance_after, t.reference, t.created_at,
              b.title AS bill_title, b.biller
         FROM transactions t
         JOIN accounts a ON a.id = t.account_id
         LEFT JOIN bills b ON b.id = t.bill_id
        WHERE a.user_id = $1
        ORDER BY t.created_at DESC
        LIMIT 50`,
      [req.userId]
    );
    res.json({ transactions: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
