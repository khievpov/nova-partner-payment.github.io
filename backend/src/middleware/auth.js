const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

// Verifies the token and loads the user (so role changes take effect immediately).
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not signed in' });
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Session expired, please sign in again' });
  }
  try {
    const { rows: [user] } = await pool.query(
      'SELECT id, full_name, email, role FROM users WHERE id = $1', [payload.sub]);
    if (!user) return res.status(401).json({ error: 'Account no longer exists' });
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Only an admin can do this' });
  next();
}

module.exports = { requireAuth, requireAdmin };
