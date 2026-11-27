const db = require('../src/config/database');
const fs = require('fs');
const path = require('path');

const ENTITY_CONFIG = [
  { table: 'prison', pk: 'prison_id', prefix: 'PRN', pad: 3 },
  { table: 'staff', pk: 'staff_id', prefix: 'STF', pad: 3 },
  { table: 'useraccount', pk: 'user_id', prefix: 'USR', pad: 3 },
  { table: 'cell', pk: 'cell_id', prefix: 'CEL', pad: 3 },
  { table: 'inmate', pk: 'inmate_id', prefix: 'INM', pad: 3 },
  { table: 'cell_assignment', pk: 'assignment_id', prefix: 'CAS', pad: 3 },
  { table: 'admission', pk: 'admission_id', prefix: 'ADM', pad: 3 },
  { table: 'releases', pk: 'release_id', prefix: 'REL', pad: 3 },
  { table: 'visitor', pk: 'visitor_id', prefix: 'VIS', pad: 3 },
  { table: 'visit', pk: 'visit_id', prefix: 'VST', pad: 3 },
  { table: 'incident', pk: 'incident_id', prefix: 'INC', pad: 3 },
  { table: 'prison_transfer', pk: 'transfer_id', prefix: 'TRF', pad: 3 },
  { table: 'courtcase', pk: 'case_id', prefix: 'LGC', pad: 3 },
  { table: 'courthearing', pk: 'hearing_id', prefix: 'HGR', pad: 3 },
  { table: 'legal_document', pk: 'document_id', prefix: 'LDO', pad: 3 },
  { table: 'medicalrecord', pk: 'medical_record_id', prefix: 'MED', pad: 3 },
  { table: 'medical_treatment', pk: 'treatment_id', prefix: 'MTR', pad: 3 },
  { table: 'rehabilitationprogram', pk: 'program_id', prefix: 'RBG', pad: 3 },
  { table: 'programenrollment', pk: 'enrollment_id', prefix: 'REN', pad: 3 },
  { table: 'reports', pk: 'report_id', prefix: 'RPT', pad: 3 },
  { table: 'audit_logs', pk: 'log_id', prefix: 'AUD', pad: 3 },
  { table: 'account_activation_tokens', pk: 'token_id', prefix: 'ACT', pad: 3 },
  { table: 'password_reset_tokens', pk: 'reset_id', prefix: 'PWR', pad: 3 },
  { table: 'mfa_recovery_codes', pk: 'code_id', prefix: 'MRC', pad: 3 },
  { table: 'email_outbox', pk: 'id', prefix: 'EML', pad: 3 }
];

// Foreign key references to update: [sourceTable, sourceCol, targetTable, targetPk]
const FK_REFERENCES = [
  // prison_id references
  ['cell', 'prison_id', 'prison', 'prison_id'],
  ['staff', 'prison_id', 'prison', 'prison_id'],
  ['prisonstaff', 'prison_id', 'prison', 'prison_id'],
  ['inmate', 'prison_id', 'prison', 'prison_id'],
  ['admission', 'prison_id', 'prison', 'prison_id'],
  ['releases', 'prison_id', 'prison', 'prison_id'],
  ['incident', 'prison_id', 'prison', 'prison_id'],
  ['visit', 'prison_id', 'prison', 'prison_id'],
  ['prison_transfer', 'from_prison_id', 'prison', 'prison_id'],
  ['prison_transfer', 'to_prison_id', 'prison', 'prison_id'],
  ['courtcase', 'prison_id', 'prison', 'prison_id'],
  ['legal_document', 'prison_id', 'prison', 'prison_id'],
  ['medicalrecord', 'prison_id', 'prison', 'prison_id'],
  ['medical_treatment', 'prison_id', 'prison', 'prison_id'],
  ['rehabilitationprogram', 'prison_id', 'prison', 'prison_id'],
  ['programenrollment', 'prison_id', 'prison', 'prison_id'],
  ['reports', 'prison_id', 'prison', 'prison_id'],

  // staff_id references
  ['useraccount', 'staff_id', 'staff', 'staff_id'],
  ['prisonstaff', 'staff_id', 'staff', 'staff_id'],
  ['cell_assignment', 'assigned_by', 'staff', 'staff_id'],
  ['prison_transfer', 'requested_by', 'staff', 'staff_id'],
  ['legal_document', 'uploaded_by', 'staff', 'staff_id'],
  ['legal_document', 'verified_by', 'staff', 'staff_id'],
  ['courtcase', 'assigned_legal_officer_id', 'staff', 'staff_id'],
  ['courthearing', 'assigned_legal_officer_id', 'staff', 'staff_id'],
  ['medicalrecord', 'assigned_medical_officer_id', 'staff', 'staff_id'],
  ['medical_treatment', 'medical_officer_id', 'staff', 'staff_id'],
  ['rehabilitationprogram', 'assigned_officer_id', 'staff', 'staff_id'],
  ['reports', 'staff_id', 'staff', 'staff_id'],

  // user_id references
  ['account_activation_tokens', 'user_id', 'useraccount', 'user_id'],
  ['password_reset_tokens', 'user_id', 'useraccount', 'user_id'],
  ['mfa_recovery_codes', 'user_id', 'useraccount', 'user_id'],
  ['user_sessions', 'user_id', 'useraccount', 'user_id'],
  ['audit_logs', 'user_id', 'useraccount', 'user_id'],
  ['reports', 'user_account_id', 'useraccount', 'user_id'],

  // cell_id references
  ['cell_assignment', 'cell_id', 'cell', 'cell_id'],
  ['inmate', 'cell_id', 'cell', 'cell_id'],

  // inmate_id references
  ['admission', 'inmate_id', 'inmate', 'inmate_id'],
  ['releases', 'inmate_id', 'inmate', 'inmate_id'],
  ['cell_assignment', 'inmate_id', 'inmate', 'inmate_id'],
  ['prison_transfer', 'inmate_id', 'inmate', 'inmate_id'],
  ['incident', 'inmate_id', 'inmate', 'inmate_id'],
  ['visit', 'inmate_id', 'inmate', 'inmate_id'],
  ['courtcase', 'inmate_id', 'inmate', 'inmate_id'],
  ['legal_document', 'inmate_id', 'inmate', 'inmate_id'],
  ['medicalrecord', 'inmate_id', 'inmate', 'inmate_id'],
  ['medical_treatment', 'inmate_id', 'inmate', 'inmate_id'],
  ['programenrollment', 'inmate_id', 'inmate', 'inmate_id'],

  // visitor_id references
  ['visit', 'visitor_id', 'visitor', 'visitor_id'],

  // case_id references
  ['courthearing', 'case_id', 'courtcase', 'case_id'],
  ['legal_document', 'case_id', 'courtcase', 'case_id'],

  // program_id references
  ['programenrollment', 'program_id', 'rehabilitationprogram', 'program_id']
];

async function runMigration() {
  console.log('=== STARTING STRING PRIMARY KEY & FOREIGN KEY MIGRATION ===');
  const conn = await db.getConnection();

  try {
    // Disable foreign key checks for migration
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    console.log('Foreign key checks disabled temporarily for schema alterations.');

    // 1. Gather existing foreign keys to drop and recreate
    const [existingFks] = await conn.query(`
      SELECT 
        TABLE_NAME, CONSTRAINT_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = 'jaildatabase' AND REFERENCED_TABLE_NAME IS NOT NULL
    `);

    console.log(`Found ${existingFks.length} existing foreign key constraints to drop.`);
    for (const fk of existingFks) {
      try {
        await conn.query(`ALTER TABLE \`${fk.TABLE_NAME}\` DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``);
        console.log(`  Dropped FK [${fk.CONSTRAINT_NAME}] on ${fk.TABLE_NAME}`);
      } catch (e) {
        console.warn(`  Could not drop FK ${fk.CONSTRAINT_NAME}: ${e.message}`);
      }
    }

    // 2. Build ID mapping for each entity
    const mappings = {}; // { tableName: { oldId: newId } }

    for (const entity of ENTITY_CONFIG) {
      const [rows] = await conn.query(`SELECT \`${entity.pk}\` FROM \`${entity.table}\` ORDER BY \`${entity.pk}\` ASC`);
      mappings[entity.table] = {};

      rows.forEach((row, idx) => {
        const oldId = row[entity.pk];
        const seq = idx + 1;
        const newId = `${entity.prefix}${String(seq).padStart(Math.max(entity.pad, String(seq).length), '0')}`;
        mappings[entity.table][oldId] = newId;
      });

      console.log(`Mapped ${rows.length} records for ${entity.table}: e.g.`, 
        Object.entries(mappings[entity.table]).slice(0, 3).map(([k, v]) => `${k} => ${v}`).join(', ')
      );
    }

    // Save mappings to disk for audit
    fs.writeFileSync(
      path.join(__dirname, 'migration_id_mappings.json'),
      JSON.stringify(mappings, null, 2),
      'utf8'
    );
    console.log('Saved migration mappings to migration_id_mappings.json.');

    // 2.5 Handle prisonstaff composite primary key table
    console.log('\n--- PREPARING prisonstaff COMPOSITE TABLE ---');
    try {
      await conn.query('ALTER TABLE `prisonstaff` DROP PRIMARY KEY');
    } catch (_) {}
    await conn.query('ALTER TABLE `prisonstaff` MODIFY COLUMN `prison_id` VARCHAR(30) NOT NULL');
    await conn.query('ALTER TABLE `prisonstaff` MODIFY COLUMN `staff_id` VARCHAR(30) NOT NULL');
    for (const [srcTable, srcCol, targetTable, targetPk] of FK_REFERENCES) {
      // Alter column data type to VARCHAR(30) NULL
      await conn.query(`ALTER TABLE \`${srcTable}\` MODIFY COLUMN \`${srcCol}\` VARCHAR(30) NULL`);
      console.log(`  Modified column ${srcTable}.${srcCol} to VARCHAR(30) NULL`);

      const map = mappings[targetTable] || {};
      for (const [oldId, newId] of Object.entries(map)) {
        await conn.query(
          `UPDATE \`${srcTable}\` SET \`${srcCol}\` = ? WHERE \`${srcCol}\` = ?`,
          [newId, oldId]
        );
      }
    }

    // Re-add composite primary key on prisonstaff
    try {
      await conn.query('ALTER TABLE `prisonstaff` ADD PRIMARY KEY (`prison_id`, `staff_id`)');
      console.log('  Restored composite primary key on prisonstaff (prison_id, staff_id)');
    } catch (e) {
      console.warn('  Note on prisonstaff PK:', e.message);
    }

    // 4. Update Primary Key columns in each entity table
    console.log('\n--- ALTERING ENTITY PRIMARY KEYS TO STRING ---');
    for (const entity of ENTITY_CONFIG) {
      const { table, pk } = entity;
      const map = mappings[table] || {};

      // First add temporary column
      await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`new_${pk}\` VARCHAR(30) NULL`);
      
      for (const [oldId, newId] of Object.entries(map)) {
        await conn.query(
          `UPDATE \`${table}\` SET \`new_${pk}\` = ? WHERE \`${pk}\` = ?`,
          [newId, oldId]
        );
      }

      // Check if table is prisonstaff (composite PK)
      if (table === 'prisonstaff') {
        await conn.query(`ALTER TABLE \`${table}\` DROP PRIMARY KEY`);
        await conn.query(`ALTER TABLE \`${table}\` DROP COLUMN \`${pk}\``);
        await conn.query(`ALTER TABLE \`${table}\` CHANGE COLUMN \`new_${pk}\` \`${pk}\` VARCHAR(30) NOT NULL`);
        await conn.query(`ALTER TABLE \`${table}\` ADD PRIMARY KEY (prison_id, staff_id)`);
      } else {
        // Drop auto_increment and primary key
        await conn.query(`ALTER TABLE \`${table}\` MODIFY COLUMN \`${pk}\` INT NOT NULL`);
        await conn.query(`ALTER TABLE \`${table}\` DROP PRIMARY KEY`);
        await conn.query(`ALTER TABLE \`${table}\` DROP COLUMN \`${pk}\``);
        await conn.query(`ALTER TABLE \`${table}\` CHANGE COLUMN \`new_${pk}\` \`${pk}\` VARCHAR(30) NOT NULL`);
        await conn.query(`ALTER TABLE \`${table}\` ADD PRIMARY KEY (\`${pk}\`)`);
      }
      console.log(`  Migrated PK on table ${table}: ${pk} is now VARCHAR(30) PRIMARY KEY`);
    }

    // 5. Re-create all foreign key constraints with matching string data types
    console.log('\n--- RE-CREATING FOREIGN KEY CONSTRAINTS ---');
    const fkConstraints = [
      ['fk_useraccount_staff', 'useraccount', 'staff_id', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_assign_cell', 'cell_assignment', 'cell_id', 'cell', 'cell_id', 'ON DELETE RESTRICT'],
      ['fk_assign_inmate', 'cell_assignment', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_assign_staff', 'cell_assignment', 'assigned_by', 'staff', 'staff_id', 'ON DELETE SET NULL'],
      ['fk_inmate_prison', 'inmate', 'prison_id', 'prison', 'prison_id', 'ON DELETE RESTRICT'],
      ['fk_inmate_cell', 'inmate', 'cell_id', 'cell', 'cell_id', 'ON DELETE SET NULL'],
      ['fk_cell_prison', 'cell', 'prison_id', 'prison', 'prison_id', 'ON DELETE CASCADE'],
      ['fk_staff_prison', 'staff', 'prison_id', 'prison', 'prison_id', 'ON DELETE SET NULL'],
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
      ['fk_reports_user_account', 'reports', 'user_account_id', 'useraccount', 'user_id', 'ON DELETE RESTRICT'],
      ['fk_activation_user', 'account_activation_tokens', 'user_id', 'useraccount', 'user_id', 'ON DELETE CASCADE'],
      ['fk_reset_user', 'password_reset_tokens', 'user_id', 'useraccount', 'user_id', 'ON DELETE CASCADE'],
      ['fk_recovery_user', 'mfa_recovery_codes', 'user_id', 'useraccount', 'user_id', 'ON DELETE CASCADE'],
      ['fk_visit_visitor', 'visit', 'visitor_id', 'visitor', 'visitor_id', 'ON DELETE CASCADE'],
      ['fk_visit_inmate', 'visit', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_case_inmate', 'courtcase', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_hearing_case', 'courthearing', 'case_id', 'courtcase', 'case_id', 'ON DELETE CASCADE'],
      ['fk_medrec_inmate', 'medicalrecord', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_rehab_program', 'programenrollment', 'program_id', 'rehabilitationprogram', 'program_id', 'ON DELETE CASCADE'],
      ['fk_rehab_inmate', 'programenrollment', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE'],
      ['fk_incident_inmate', 'incident', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE SET NULL'],
      ['fk_admission_inmate', 'admission', 'inmate_id', 'inmate', 'inmate_id', 'ON DELETE CASCADE']
    ];

    for (const [cName, tbl, col, refTbl, refCol, action] of fkConstraints) {
      try {
        await conn.query(`
          ALTER TABLE \`${tbl}\`
          ADD CONSTRAINT \`${cName}\`
          FOREIGN KEY (\`${col}\`) REFERENCES \`${refTbl}\` (\`${refCol}\`) ${action}
        `);
        console.log(`  Created FK [${cName}]: ${tbl}.${col} -> ${refTbl}.${refCol} ${action}`);
      } catch (e) {
        console.warn(`  Warning creating FK ${cName}: ${e.message}`);
      }
    }

    // 6. Safely remove id_sequences table if it exists
    console.log('\n--- REMOVING id_sequences TABLE ---');
    await conn.query('DROP TABLE IF EXISTS `id_sequences`');
    console.log('  Successfully dropped obsolete `id_sequences` table.');

    // Re-enable foreign key checks
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Foreign key checks re-enabled.');

    console.log('\n=== MIGRATION COMPLETED SUCCESSFULLY ===');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    try {
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    } catch (_) {}
    process.exit(1);
  } finally {
    conn.release();
  }
}

runMigration();
