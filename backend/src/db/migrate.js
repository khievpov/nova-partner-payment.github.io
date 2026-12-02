// Creates all tables and makes sure the company account exists. Run with: npm run db:migrate
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('./pool');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  try {
    await pool.query(sql);
    const { rowCount } = await pool.query('SELECT 1 FROM company_accounts LIMIT 1');
    if (!rowCount) {
      await pool.query(
        'INSERT INTO company_accounts (name, account_number, balance) VALUES ($1, $2, 0)',
        [process.env.COMPANY_NAME || 'My Company Co., Ltd.', '000 123 456']
      );
    }
    console.log('Database schema is ready.');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
