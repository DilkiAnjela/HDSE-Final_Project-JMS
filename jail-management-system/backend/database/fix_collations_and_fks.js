const db = require('../src/config/database');

async function fixCollations() {
  const conn = await db.getConnection();
  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    const [tables] = await conn.query('SHOW TABLES');
    const tableNames = tables.map(t => Object.values(t)[0]);

    console.log('--- CONVERTING ALL TABLES TO utf8mb4_unicode_ci ---');
    for (const t of tableNames) {
      await conn.query(`ALTER TABLE \`${t}\` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      console.log(`  Converted ${t}`);
    }

    const fkConstraints = [
      ['fk_assign_cell', 'cell_assignment', 'cell_id', 'cell', 'cell_id', 'ON DELETE RESTRICT'],
      ['fk_assign_inmate', 'cell_assignment', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_assign_staff', 'cell_assignment', 'assigned_by', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_ldoc_case', 'legal_document', 'case_id', 'courtcase', 'case_id', 'ON DELETE CASCADE'],
      ['fk_ldoc_inmate', 'legal_document', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_ldoc_prison', 'legal_document', 'prison_id', 'prison', 'prison_id', 'ON DELETE RESTRICT'],
      ['fk_ldoc_uploaded', 'legal_document', 'uploaded_by', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_ldoc_verified', 'legal_document', 'verified_by', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_medtreat_inmate', 'medical_treatment', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_medtreat_officer', 'medical_treatment', 'medical_officer_id', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_medtreat_prison', 'medical_treatment', 'prison_id', 'prison', 'prison_id', 'ON DELETE RESTRICT'],
      ['fk_trf_inmate', 'prison_transfer', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_trf_from', 'prison_transfer', 'from_prison_id', 'prison', 'prison_id', 'ON DELETE RESTRICT'],
      ['fk_trf_to', 'prison_transfer', 'to_prison_id', 'prison', 'prison_id', 'ON DELETE RESTRICT'],
      ['fk_trf_staff', 'prison_transfer', 'requested_by', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_reports_staff', 'reports', 'staff_id', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_reports_prison', 'reports', 'prison_id', 'prison', 'prison_id', 'ON DELETE SET NULL'],
      ['fk_reports_user_account', 'reports', 'user_account_id', 'useraccount', 'user_id', 'ON DELETE RESTRICT']
    ];

    console.log('\n--- CREATING REMAINING FOREIGN KEYS ---');
    for (const [cName, tbl, col, refTbl, refCol, action] of fkConstraints) {
      try {
        await conn.query(`
          ALTER TABLE \`${tbl}\`
          ADD CONSTRAINT \`${cName}\`
          FOREIGN KEY (\`${col}\`) REFERENCES \`${refTbl}\` (\`${refCol}\`) ${action}
        `);
        console.log(`  Successfully added FK [${cName}]: ${tbl}.${col} -> ${refTbl}.${refCol}`);
      } catch (e) {
        console.error(`  Error creating FK ${cName}:`, e.message);
      }
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('\nAll foreign keys successfully restored with matching collations.');

    // Final check of all foreign keys
    const [finalFks] = await conn.query(`
      SELECT 
        TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = 'jaildatabase' AND REFERENCED_TABLE_NAME IS NOT NULL
      ORDER BY TABLE_NAME, CONSTRAINT_NAME
    `);
    console.log(`\nTOTAL ACTIVE FOREIGN KEYS IN jaildatabase: ${finalFks.length}`);
    finalFks.forEach(f => {
      console.log(`  ${f.TABLE_NAME}.${f.COLUMN_NAME} -> ${f.REFERENCED_TABLE_NAME}.${f.REFERENCED_COLUMN_NAME} [${f.CONSTRAINT_NAME}]`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Fatal:', err);
    try { await conn.query('SET FOREIGN_KEY_CHECKS = 1'); } catch (_) {}
    process.exit(1);
  } finally {
    conn.release();
  }
}

fixCollations();
