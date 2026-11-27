const db = require('../src/config/database');

async function testQuery() {
  const [staff] = await db.query('SELECT * FROM staff LIMIT 3');
  console.log('staff rows:', staff.map(s => ({ staff_id: s.staff_id, name: s.full_name || s.name || s.first_name, prison_id: s.prison_id })));
  const [users] = await db.query('SELECT user_id, username, staff_id, role FROM useraccount LIMIT 3');
  console.log('useraccount rows:', users);
  const [prisons] = await db.query('SELECT prison_id, prison_name FROM prison LIMIT 3');
  console.log('prison rows:', prisons);
  const [cells] = await db.query('SELECT cell_id, cell_number, prison_id FROM cell LIMIT 3');
  console.log('cell rows:', cells);
  const [reports] = await db.query('SELECT report_id, report_title, staff_id, prison_id, user_account_id FROM reports LIMIT 3');
  console.log('reports rows:', reports);
  process.exit(0);
}

testQuery().catch(err => {
  console.error(err);
  process.exit(1);
});
