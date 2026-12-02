const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// When true (default), staff can only request payments; an admin who did not request it must approve.
const requireApproval = () => (process.env.REQUIRE_APPROVAL || 'true').toLowerCase() !== 'false';

const SELECT = `
  SELECT p.id, p.partner_id, p.amount, p.currency, p.invoice_ref, p.description, p.due_date, p.status,
         p.requested_by, p.decided_at, p.reject_reason, p.created_at,
         pa.name AS partner_name, pa.bank_name, pa.bank_account_name, pa.bank_account_number,
         r.full_name AS requested_by_name, d.full_name AS decided_by_name
    FROM payments p
    JOIN partners pa ON pa.id = p.partner_id
    LEFT JOIN users r ON r.id = p.requested_by
    LEFT JOIN users d ON d.id = p.decided_by`;

async function loadPayment(db, id) {
  const { rows: [p] } = await db.query(`${SELECT} WHERE p.id = $1`, [id]);
  return p;
}

// Can the current user pay/reject this payment? Returns an error message or null.
function decisionBlocker(user, payment) {
  if (!requireApproval()) return null;
  if (user.role !== 'admin') return 'Only an admin can approve partner payments';
  if (payment.requested_by === user.id) return 'You cannot approve a payment you requested. Ask another admin.';
  return null;
}

router.get('/config', (req, res) => res.json({ requireApproval: requireApproval() }));

// GET /api/payments?status=pending|paid|rejected
router.get('/', async (req, res, next) => {
  try {
    const params = [];
    let where = '';
    if (['pending', 'paid', 'rejected'].includes(req.query.status)) {
      params.push(req.query.status);
      where = 'WHERE p.status = $1';
    }
    const { rows } = await pool.query(
      `${SELECT} ${where}
        ORDER BY (p.status <> 'pending'), p.due_date NULLS LAST, p.created_at DESC
        LIMIT 200`, params);
    res.json({ payments: rows.map((p) => ({ ...p, can_decide: !decisionBlocker(req.user, p) })) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const p = await loadPayment(pool, Number(req.params.id) || 0);
    if (!p) return res.status(404).json({ error: 'Payment not found' });
    res.json({ payment: { ...p, can_decide: !decisionBlocker(req.user, p) } });
  } catch (err) {
    next(err);
  }
});

// Create a payment request to a partner.
router.post('/', async (req, res, next) => {
  try {
    const partnerId = Number(req.body.partnerId) || 0;
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Amount must be greater than 0' });
    const { rows: [partner] } = await pool.query('SELECT id, active FROM partners WHERE id = $1', [partnerId]);
    if (!partner) return res.status(400).json({ error: 'Choose a partner' });
    if (!partner.active) return res.status(400).json({ error: 'This partner is inactive' });

    const { rows: [{ id }] } = await pool.query(
      `INSERT INTO payments (partner_id, amount, invoice_ref, description, due_date, requested_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [partnerId, amount.toFixed(2), req.body.invoiceRef || null, req.body.description || null,
       req.body.dueDate || null, req.user.id]);
    const p = await loadPayment(pool, id);
    res.status(201).json({ payment: { ...p, can_decide: !decisionBlocker(req.user, p) } });
  } catch (err) {
    if (err.code === '22007' || err.code === '22008') return res.status(400).json({ error: 'Invalid due date' });
    next(err);
  }
});

// Approve and pay: debit the company account, mark paid, write the ledger — atomically.
router.post('/:id/pay', async (req, res, next) => {
  const id = Number(req.params.id) || 0;
  const client = await pool.connect();
  const fail = async (status, error) => {
    await client.query('ROLLBACK');
    return res.status(status).json({ error });
  };
  try {
    await client.query('BEGIN');
    const { rows: [payment] } = await client.query('SELECT * FROM payments WHERE id = $1 FOR UPDATE', [id]);
    if (!payment) return await fail(404, 'Payment not found');
    if (payment.status !== 'pending') return await fail(409, `This payment is already ${payment.status}`);
    const blocker = decisionBlocker(req.user, payment);
    if (blocker) return await fail(403, blocker);

    const { rows: [account] } = await client.query(
      'SELECT * FROM company_accounts ORDER BY id LIMIT 1 FOR UPDATE');
    if (Number(account.balance) < Number(payment.amount)) return await fail(402, 'Insufficient company balance');

    const { rows: [updated] } = await client.query(
      `UPDATE company_accounts SET balance = balance - $1 WHERE id = $2
       RETURNING id, name, account_number, currency, balance`, [payment.amount, account.id]);
    await client.query(
      `UPDATE payments SET status = 'paid', decided_by = $1, decided_at = NOW() WHERE id = $2`,
      [req.user.id, id]);
    const { rows: [transaction] } = await client.query(
      `INSERT INTO transactions (account_id, payment_id, type, amount, balance_after, created_by)
       VALUES ($1, $2, 'partner_payment', $3, $4, $5) RETURNING *`,
      [account.id, id, -payment.amount, updated.balance, req.user.id]);
    await client.query('COMMIT');

    const p = await loadPayment(pool, id);
    res.json({ payment: { ...p, can_decide: false }, account: updated, transaction });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

router.post('/:id/reject', async (req, res, next) => {
  const id = Number(req.params.id) || 0;
  const reason = String(req.body.reason || '').trim().slice(0, 255) || null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [payment] } = await client.query('SELECT * FROM payments WHERE id = $1 FOR UPDATE', [id]);
    if (!payment) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Payment not found' }); }
    if (payment.status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: `This payment is already ${payment.status}` });
    }
    // The requester may always cancel their own request; otherwise the normal approval rule applies.
    const blocker = payment.requested_by === req.user.id ? null : decisionBlocker(req.user, payment);
    if (blocker) { await client.query('ROLLBACK'); return res.status(403).json({ error: blocker }); }

    await client.query(
      `UPDATE payments SET status = 'rejected', decided_by = $1, decided_at = NOW(), reject_reason = $2 WHERE id = $3`,
      [req.user.id, reason, id]);
    await client.query('COMMIT');
    const p = await loadPayment(pool, id);
    res.json({ payment: { ...p, can_decide: false } });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
