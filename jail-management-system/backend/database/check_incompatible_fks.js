const db = require('../src/config/database');

async function checkCollation() {
  const [cols] = await db.query(`
    SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, CHARACTER_SET_NAME, COLLATION_NAME, COLUMN_TYPE
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'jaildatabase' AND TABLE_NAME IN ('cell', 'cell_assignment', 'staff', 'inmate', 'legal_document', 'medical_treatment', 'prison_transfer', 'reports', 'prison')
      AND (COLUMN_NAME LIKE '%_id' OR COLUMN_KEY = 'PRI')
    ORDER BY COLUMN_NAME, TABLE_NAME
  `);
  cols.forEach(c => {
    console.log(`${c.TABLE_NAME}.${c.COLUMN_NAME}: ${c.COLUMN_TYPE} [${c.COLLATION_NAME}]`);
  });
  process.exit(0);
}

checkCollation().catch(console.error);
