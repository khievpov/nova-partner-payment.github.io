const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id, full_name, email, role, created_at FROM users ORDER BY created_at');
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

// Admin changes someone's role. Keeps at least one admin.
router.patch('/:id/role', requireAdmin, async (req, res, next) => {
  const role = req.body.role;
  if (!['admin', 'staff'].includes(role)) return res.status(400).json({ error: 'Role must be admin or staff' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');
    if (role === 'staff') {
      const { rows: [{ n }] } = await client.query(
        `SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin' AND id <> $1`, [Number(req.params.id) || 0]);
      if (n === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'There must be at least one admin' });
      }
    }
    const { rows: [user] } = await client.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, full_name, email, role, created_at',
      [role, Number(req.params.id) || 0]);
    if (!user) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'User not found' }); }
    await client.query('COMMIT');
    res.json({ user });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
