// Demo data: company account, an admin, a staff member, partners and payment requests.
// Run with: npm run db:seed   (safe to run once on an empty database)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./pool');

(async () => {
  const client = await pool.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM users LIMIT 1');
    if (rowCount) {
      console.log('Database already has users, skipping seed.');
      return;
    }
    await client.query('BEGIN');
    const hash = await bcrypt.hash('password123', 10);
    const { rows: [admin] } = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES ('Finance Admin', 'admin@company.test', $1, 'admin') RETURNING id`, [hash]);
    const { rows: [staff] } = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES ('Sales Staff', 'staff@company.test', $1, 'staff') RETURNING id`, [hash]);

    // migrate.js already created the company account; give it an opening balance.
    const start = Number(process.env.STARTING_BALANCE || 50000);
    let { rows: [acct] } = await client.query('SELECT id FROM company_accounts ORDER BY id LIMIT 1');
    if (!acct) {
      ({ rows: [acct] } = await client.query(
        `INSERT INTO company_accounts (name, account_number) VALUES ($1, '000 123 456') RETURNING id`,
        [process.env.COMPANY_NAME || 'My Company Co., Ltd.']));
    }
    const { rows: [funded] } = await client.query(
      'UPDATE company_accounts SET balance = balance + $1 WHERE id = $2 RETURNING balance', [start, acct.id]);
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, created_by)
       VALUES ($1, 'deposit', $2, $3, $4)`, [acct.id, start, funded.balance, admin.id]);

    const partners = [
      ['Mekong Logistics', 'Dara Sok', 'dara@mekong.test', '012 345 678', 'Partner Bank', 'MEKONG LOGISTICS CO LTD', '001 234 567'],
      ['Angkor Supplies', 'Sophea Chan', 'sophea@angkor.test', '015 222 333', 'Partner Bank', 'ANGKOR SUPPLIES', '002 345 678'],
      ['Sunrise Printing', 'Vuthy Lim', 'vuthy@sunrise.test', '017 888 999', 'City Bank', 'SUNRISE PRINTING', '9900 1122 33'],
    ];
    const ids = [];
    for (const p of partners) {
      const { rows: [r] } = await client.query(
        `INSERT INTO partners (name, contact_name, email, phone, bank_name, bank_account_name, bank_account_number, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, [...p, admin.id]);
      ids.push(r.id);
    }
    const payments = [
      [ids[0], 3500, 'INV-1001', 'Freight services – November', 5],
      [ids[1], 650, 'INV-2044', 'Office supplies', 10],
      [ids[2], 480, 'INV-0310', 'Brochure printing', 14],
    ];
    for (const [pid, amt, ref, desc, days] of payments) {
      await client.query(
        `INSERT INTO payments (partner_id, amount, invoice_ref, description, due_date, requested_by)
         VALUES ($1,$2,$3,$4,CURRENT_DATE + $5::int,$6)`, [pid, amt, ref, desc, days, staff.id]);
    }
    await client.query('COMMIT');
    console.log('Seeded demo data:');
    console.log('  admin@company.test / password123  (admin: approves & pays)');
    console.log('  staff@company.test / password123  (staff: requests payments)');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
