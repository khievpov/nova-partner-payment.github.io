const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USER_FIELDS = 'id, full_name, email, role, created_at';

const sign = (user) =>
  jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

// Anyone can create an account. The very first account becomes the admin; everyone after is staff
// until an admin promotes them on the Team page.
router.post('/register', async (req, res, next) => {
  const fullName = String(req.body.fullName || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!fullName) return res.status(400).json({ error: 'Full name is required' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  const allowed = (process.env.ALLOWED_EMAIL_DOMAIN || '').trim().toLowerCase();
  if (allowed && !email.endsWith('@' + allowed)) {
    return res.status(403).json({ error: `Use your @${allowed} work email` });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');
    const { rows: [{ count }] } = await client.query('SELECT COUNT(*)::int AS count FROM users');
    const passwordHash = await bcrypt.hash(password, 10);
    const { rows: [user] } = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING ${USER_FIELDS}`,
      [fullName, email, passwordHash, count === 0 ? 'admin' : 'staff']
    );
    await client.query('COMMIT');
    res.status(201).json({ token: sign(user), user });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') return res.status(409).json({ error: 'An account with this email already exists' });
    next(err);
  } finally {
    client.release();
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const { rows: [user] } = await pool.query(
      `SELECT ${USER_FIELDS}, password_hash FROM users WHERE email = $1`, [email]);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Incorrect email or password' });
    }
    delete user.password_hash;
    res.json({ token: sign(user), user });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

module.exports = router;
