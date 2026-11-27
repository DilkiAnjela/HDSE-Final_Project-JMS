const db = require('../src/config/database');

async function inspectSchema() {
  const [tables] = await db.query('SHOW TABLES');
  const tableNames = tables.map(t => Object.values(t)[0]);
  console.log('TABLES IN jaildatabase (' + tableNames.length + '):', tableNames);

  const fkMap = [];
  const pkMap = {};
  const rowCountMap = {};

  for (const t of tableNames) {
    const [pks] = await db.query(`
      SELECT COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, EXTRA 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'jaildatabase' AND TABLE_NAME = ? AND COLUMN_KEY = 'PRI'
    `, [t]);
    pkMap[t] = pks;

    const [fks] = await db.query(`
      SELECT 
        COLUMN_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = 'jaildatabase' AND TABLE_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL
    `, [t]);
    if (fks.length > 0) {
      fkMap.push({ table: t, fks });
    }

    const [countRes] = await db.query(`SELECT COUNT(*) as cnt FROM \`${t}\``);
    rowCountMap[t] = countRes[0].cnt;
  }

  console.log('\n--- PRIMARY KEYS & ROW COUNTS ---');
  for (const [t, pks] of Object.entries(pkMap)) {
    console.log(`${t} (${rowCountMap[t]} rows):`, pks.map(p => `${p.COLUMN_NAME} [${p.COLUMN_TYPE}, ${p.EXTRA}]`).join(', '));
  }

  console.log('\n--- FOREIGN KEYS ---');
  for (const item of fkMap) {
    console.log(item.table + ':');
    item.fks.forEach(f => {
      console.log(`  ${f.COLUMN_NAME} -> ${f.REFERENCED_TABLE_NAME}.${f.REFERENCED_COLUMN_NAME} [${f.CONSTRAINT_NAME}]`);
    });
  }

  // Check columns across tables that end with _id
  console.log('\n--- ALL ID COLUMNS ---');
  const [allIdCols] = await db.query(`
    SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, COLUMN_KEY
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'jaildatabase' AND (COLUMN_NAME LIKE '%_id' OR COLUMN_NAME = 'id' OR COLUMN_KEY = 'PRI')
    ORDER BY TABLE_NAME, ORDINAL_POSITION
  `);
  allIdCols.forEach(col => {
    console.log(`${col.TABLE_NAME}.${col.COLUMN_NAME} (${col.COLUMN_TYPE}) Key:${col.COLUMN_KEY}`);
  });

  process.exit(0);
}

inspectSchema().catch(err => {
  console.error(err);
  process.exit(1);
});
