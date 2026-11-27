'use strict';
const pool = require('../src/config/database');

async function main() {
  const conn = await pool.getConnection();
  try {
    console.log('Checking for prisonstaff table...');
    const [tables] = await conn.query("SHOW TABLES LIKE 'prisonstaff'");
    if (tables.length === 0) {
      console.log('prisonstaff table does not exist.');
      return;
    }

    console.log('Dropping table prisonstaff...');
    await conn.query('DROP TABLE IF EXISTS `prisonstaff`');
    console.log('Successfully dropped prisonstaff table.');

    const [verify] = await conn.query("SHOW TABLES LIKE 'prisonstaff'");
    console.log('Verification: prisonstaff table exists:', verify.length > 0 ? 'YES' : 'NO (Confirmed dropped)');
  } finally {
    conn.release();
    await pool.end();
  }
}

main().catch(err => {
  console.error('Failed to drop table:', err);
  process.exit(1);
});
