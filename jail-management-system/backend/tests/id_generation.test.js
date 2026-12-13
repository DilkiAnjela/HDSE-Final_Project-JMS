const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const test = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/config/database');
const {
  generateNextCode,
  syncSequence,
  formatCode,
  toFormattedId,
  ENTITY_CONFIG
} = require('../src/services/idGeneratorService');

const CREATED_PREFIX = 'TEST_PK_GEN_';

test('formatCode pads to 3+ digits and rolls over cleanly past 999 -> 1000', () => {
  assert.equal(formatCode('INM', 1, 3), 'INM001');
  assert.equal(formatCode('STF', 42, 3), 'STF042');
  assert.equal(formatCode('PRN', 999, 3), 'PRN999');
  assert.equal(formatCode('INM', 1000, 3), 'INM1000');
  assert.equal(formatCode('AUD', 1398, 3), 'AUD1398');
  assert.equal(toFormattedId('INMATE', 7), 'INM007');
  assert.equal(toFormattedId('INMATE', 'INM007'), 'INM007');
});

test('Centralized id_sequences table covers every configured entity with unique prefixes >= live MAX', async () => {
  const [seqRows] = await pool.query(
    'SELECT entity_name, table_name, pk_column, prefix, next_number, padding FROM id_sequences'
  );
  const seqMap = new Map(seqRows.map((r) => [r.entity_name, r]));
  const prefixes = new Set();

  for (const [entityName, cfg] of Object.entries(ENTITY_CONFIG)) {
    assert.ok(seqMap.has(entityName), `Missing id_sequences row for ${entityName}`);
    const row = seqMap.get(entityName);
    assert.equal(row.prefix, cfg.prefix, `Prefix mismatch for ${entityName}`);
    assert.equal(row.table_name, cfg.table, `Table mismatch for ${entityName}`);
    assert.equal(row.pk_column, cfg.pk, `PK column mismatch for ${entityName}`);
    assert.equal(Number(row.padding), cfg.padding, `Padding mismatch for ${entityName}`);
    assert.ok(!prefixes.has(row.prefix), `Duplicate prefix detected: ${row.prefix}`);
    prefixes.add(row.prefix);

    const [maxRows] = await pool.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(\`${cfg.pk}\`, ${cfg.prefix.length + 1}) AS UNSIGNED)), 0) AS max_val
       FROM \`${cfg.table}\`
       WHERE \`${cfg.pk}\` LIKE ? AND SUBSTRING(\`${cfg.pk}\`, ${cfg.prefix.length + 1}) REGEXP '^[0-9]+$'`,
      [`${cfg.prefix}%`]
    );
    const liveMax = Number(maxRows[0]?.max_val || 0);
    assert.ok(
      Number(row.next_number) > liveMax,
      `${entityName} next_number (${row.next_number}) must be strictly greater than live MAX (${liveMax})`
    );
  }
});

test('Independent entity counters increment separately without global cross-contamination', async () => {
  const createdPrisons = [];
  const createdStaff = [];

  try {
    const p1 = await generateNextCode('PRISON');
    const s1 = await generateNextCode('STAFF');
    const p2 = await generateNextCode('PRISON');
    const s2 = await generateNextCode('STAFF');

    createdPrisons.push(p1, p2);
    createdStaff.push(s1, s2);

    assert.ok(p1.startsWith('PRN') && p2.startsWith('PRN'));
    assert.ok(s1.startsWith('STF') && s2.startsWith('STF'));

    const p1Num = Number(p1.slice(3));
    const p2Num = Number(p2.slice(3));
    const s1Num = Number(s1.slice(3));
    const s2Num = Number(s2.slice(3));

    assert.equal(p2Num, p1Num + 1);
    assert.equal(s2Num, s1Num + 1);
  } finally {
    await syncSequence('PRISON');
    await syncSequence('STAFF');
  }
});

test('Concurrent Promise.all ID generation + real relational DB INSERTs produce zero duplicates & valid FKs', async () => {
  const insertedPrisonIds = [];
  const insertedCellIds = [];
  const insertedStaffIds = [];
  const insertedUserIds = [];

  try {
    // 1. Concurrent generation of 12 PRISON + 12 CELL IDs simultaneously across separate connections/transactions
    const concurrentPrisonCount = 12;
    const prisonResults = await Promise.all(
      Array.from({ length: concurrentPrisonCount }, async (_, idx) => {
        const conn = await pool.getConnection();
        try {
          await conn.beginTransaction();
          const prisonId = await generateNextCode('PRISON', conn);
          const uniqueSuffix = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
          await conn.execute(
            `INSERT INTO prison (
              prison_id, prison_code, prison_name, prison_type, address, district, contact_number, capacity, status
            ) VALUES (?, ?, ?, 'Remand Prison', 'Test Lane 1', 'Colombo', '+94110000000', 50, 'ACTIVE')`,
            [prisonId, `${CREATED_PREFIX}${idx}_${uniqueSuffix}`.slice(0, 20), `${CREATED_PREFIX}Prison ${idx}`]
          );
          await conn.commit();
          return prisonId;
        } catch (err) {
          await conn.rollback().catch(() => {});
          throw err;
        } finally {
          conn.release();
        }
      })
    );

    insertedPrisonIds.push(...prisonResults);
    assert.equal(new Set(prisonResults).size, concurrentPrisonCount, 'Concurrent prisons must have 100% unique IDs');
    const sortedNums = prisonResults.map((id) => Number(id.slice(3))).sort((a, b) => a - b);
    for (let i = 1; i < sortedNums.length; i += 1) {
      assert.equal(sortedNums[i], sortedNums[i - 1] + 1, 'Prison sequence numbers must increment strictly sequentially');
    }

    // 2. Concurrent child CELL inserts linked by FK to the newly created PRISON PKs
    const parentPrisonId = insertedPrisonIds[0];
    const cellResults = await Promise.all(
      Array.from({ length: 6 }, async (_, idx) => {
        const conn = await pool.getConnection();
        try {
          await conn.beginTransaction();
          const cellId = await generateNextCode('CELL', conn);
          await conn.execute(
            `INSERT INTO cell (
              cell_id, prison_id, block, floor, cell_number, cell_type, capacity, security_level, status, remarks
            ) VALUES (?, ?, 'Block T', 1, ?, 'GENERAL', 4, 'MEDIUM', 'AVAILABLE', 'Concurrency test')`,
            [cellId, parentPrisonId, `T-${idx + 101}`]
          );
          await conn.commit();
          return cellId;
        } catch (err) {
          await conn.rollback().catch(() => {});
          throw err;
        } finally {
          conn.release();
        }
      })
    );

    insertedCellIds.push(...cellResults);
    assert.equal(new Set(cellResults).size, 6, 'Concurrent cells must have 100% unique IDs');

    // Verify FK relationship in DB
    const [fkJoined] = await pool.query(
      `SELECT c.cell_id, p.prison_id
       FROM cell c
       JOIN prison p ON c.prison_id = p.prison_id
       WHERE c.cell_id IN (?)`,
      [insertedCellIds]
    );
    assert.equal(fkJoined.length, 6);
    fkJoined.forEach((row) => assert.equal(row.prison_id, parentPrisonId));

    // 3. Concurrent STAFF + USER_ACCOUNT relational pair creation
    const staffUserPairs = await Promise.all(
      Array.from({ length: 4 }, async (_, idx) => {
        const conn = await pool.getConnection();
        try {
          await conn.beginTransaction();
          const staffId = await generateNextCode('STAFF', conn);
          const userId = await generateNextCode('USER_ACCOUNT', conn);
          const uniq = `${Date.now().toString().slice(-6)}${idx}`;
          await conn.execute(
            `INSERT INTO staff (
              staff_id, staff_number, full_name, NIC, date_of_birth, gender,
              designation, department, prison_id, phone, email, date_joined, status
            ) VALUES (?, ?, ?, ?, '1990-05-01', 'MALE', 'Prison Officer', 'Operations', ?, '+94770000001', ?, CURDATE(), 'ACTIVE')`,
            [
              staffId,
              `TST-${uniq}`.slice(0, 20),
              `Test Officer ${idx}`,
              `90123${uniq}`.slice(0, 12),
              parentPrisonId,
              `test_pk_${uniq}@jms.test`
            ]
          );
          await conn.execute(
            `INSERT INTO useraccount (
              user_id, user_code, staff_id, username, password_hash, role,
              two_factor_enabled, failed_login_attempts, account_status, created_at
            ) VALUES (?, ?, ?, ?, NULL, 'PRISON_OFFICER', 0, 0, 'PENDING_ACTIVATION', NOW())`,
            [userId, userId, staffId, `test_pk_usr_${uniq}`]
          );
          await conn.commit();
          return { staffId, userId };
        } catch (err) {
          await conn.rollback().catch(() => {});
          throw err;
        } finally {
          conn.release();
        }
      })
    );

    for (const pair of staffUserPairs) {
      insertedStaffIds.push(pair.staffId);
      insertedUserIds.push(pair.userId);
    }
    assert.equal(new Set(insertedStaffIds).size, 4);
    assert.equal(new Set(insertedUserIds).size, 4);
  } finally {
    if (insertedUserIds.length) {
      await pool.query('DELETE FROM useraccount WHERE user_id IN (?)', [insertedUserIds]);
    }
    if (insertedStaffIds.length) {
      await pool.query('DELETE FROM staff WHERE staff_id IN (?)', [insertedStaffIds]);
    }
    if (insertedCellIds.length) {
      await pool.query('DELETE FROM cell WHERE cell_id IN (?)', [insertedCellIds]);
    }
    if (insertedPrisonIds.length) {
      await pool.query('DELETE FROM prison WHERE prison_id IN (?)', [insertedPrisonIds]);
    }
    await syncSequence('USER_ACCOUNT');
    await syncSequence('STAFF');
    await syncSequence('CELL');
    await syncSequence('PRISON');
  }
});

test('Sequence rollover at 999 -> 1000 works seamlessly inside id_sequences', async () => {
  const scratchKey = 'TEST_ROLLOVER';
  try {
    await pool.query(
      `INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
       VALUES (?, 'sessions', 'session_id', 'ZZZ', 998, 3)
       ON DUPLICATE KEY UPDATE next_number = 998`,
      [scratchKey]
    );
    const id998 = await generateNextCode(scratchKey);
    const id999 = await generateNextCode(scratchKey);
    const id1000 = await generateNextCode(scratchKey);
    const id1001 = await generateNextCode(scratchKey);

    assert.equal(id998, 'ZZZ998');
    assert.equal(id999, 'ZZZ999');
    assert.equal(id1000, 'ZZZ1000');
    assert.equal(id1001, 'ZZZ1001');
  } finally {
    await pool.query('DELETE FROM id_sequences WHERE entity_name = ?', [scratchKey]);
  }
});

test.after(async () => {
  await pool.end();
});
