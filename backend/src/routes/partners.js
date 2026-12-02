const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

const FIELDS = ['name', 'contact_name', 'email', 'phone', 'bank_name', 'bank_account_name', 'bank_account_number'];
const REQUIRED = { name: 'Partner name', bank_name: 'Bank name', bank_account_name: 'Account name', bank_account_number: 'Account number' };

function readPartner(body) {
  const data = {};
  for (const f of FIELDS) data[f] = body[f] == null ? null : String(body[f]).trim() || null;
  for (const [f, label] of Object.entries(REQUIRED)) if (!data[f]) return { error: `${label} is required` };
  return { data };
}

// List partners with totals.
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT pa.*,
              COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'paid'), 0)    AS total_paid,
              COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'pending'), 0) AS total_pending,
              COUNT(p.id) FILTER (WHERE p.status = 'pending')::int            AS pending_count
         FROM partners pa
         LEFT JOIN payments p ON p.partner_id = pa.id
        WHERE pa.active OR $1
        GROUP BY pa.id
        ORDER BY pa.name`, [req.query.all === '1']);
    res.json({ partners: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id) || 0;
    const { rows: [partner] } = await pool.query('SELECT * FROM partners WHERE id = $1', [id]);
    if (!partner) return res.status(404).json({ error: 'Partner not found' });
    const { rows: payments } = await pool.query(
      `SELECT p.id, p.amount, p.currency, p.invoice_ref, p.description, p.due_date, p.status,
              p.decided_at, p.reject_reason, p.created_at,
              r.full_name AS requested_by_name, d.full_name AS decided_by_name
         FROM payments p
         LEFT JOIN users r ON r.id = p.requested_by
         LEFT JOIN users d ON d.id = p.decided_by
        WHERE p.partner_id = $1
        ORDER BY p.created_at DESC`, [id]);
    res.json({ partner, payments });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  const { data, error } = readPartner(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const { rows: [partner] } = await pool.query(
      `INSERT INTO partners (${FIELDS.join(', ')}, created_by)
       VALUES (${FIELDS.map((_, i) => `$${i + 1}`).join(', ')}, $${FIELDS.length + 1}) RETURNING *`,
      [...FIELDS.map((f) => data[f]), req.user.id]);
    res.status(201).json({ partner });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  const { data, error } = readPartner(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const active = req.body.active === undefined ? true : !!req.body.active;
    const { rows: [partner] } = await pool.query(
      `UPDATE partners SET ${FIELDS.map((f, i) => `${f} = $${i + 1}`).join(', ')}, active = $${FIELDS.length + 1}
        WHERE id = $${FIELDS.length + 2} RETURNING *`,
      [...FIELDS.map((f) => data[f]), active, Number(req.params.id) || 0]);
    if (!partner) return res.status(404).json({ error: 'Partner not found' });
    res.json({ partner });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
