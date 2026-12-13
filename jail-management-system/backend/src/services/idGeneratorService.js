'use strict';

const mysql = require('mysql2/promise');
const pool = require('../config/database');

let seqPool = null;
let poolEndHooked = false;

/**
 * Dedicated lightweight pool for short autonomous id_sequences transactions.
 * Prevents main-pool connection exhaustion if all main connections hold outer
 * business transactions while guaranteeing atomic, collision-free ID allocation.
 */
function getSequencePool() {
  if (!seqPool) {
    seqPool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'jaildatabase',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: '+05:30'
    });
  }

  if (!poolEndHooked && pool && typeof pool.end === 'function') {
    poolEndHooked = true;
    const origEnd = pool.end.bind(pool);
    pool.end = async (...args) => {
      await closeSequencePool();
      return origEnd(...args);
    };
  }

  return seqPool;
}

async function closeSequencePool() {
  if (seqPool) {
    const closing = seqPool;
    seqPool = null;
    await closing.end().catch(() => {});
  }
}

/**
 * Standard entity configuration for meaningful, human-readable primary key string IDs
 */
const ENTITY_CONFIG = {
  INMATE: { prefix: 'INM', padding: 3, table: 'inmate', pk: 'inmate_id' },
  STAFF: { prefix: 'STF', padding: 3, table: 'staff', pk: 'staff_id' },
  USER_ACCOUNT: { prefix: 'USR', padding: 3, table: 'useraccount', pk: 'user_id' },
  PRISON: { prefix: 'PRN', padding: 3, table: 'prison', pk: 'prison_id' },
  CELL: { prefix: 'CEL', padding: 3, table: 'cell', pk: 'cell_id' },
  CELL_ASSIGNMENT: { prefix: 'CAS', padding: 3, table: 'cell_assignment', pk: 'assignment_id' },
  ADMISSION: { prefix: 'ADM', padding: 3, table: 'admission', pk: 'admission_id' },
  RELEASE: { prefix: 'REL', padding: 3, table: 'releases', pk: 'release_id' },
  VISITOR: { prefix: 'VIS', padding: 3, table: 'visitor', pk: 'visitor_id' },
  VISIT: { prefix: 'VST', padding: 3, table: 'visit', pk: 'visit_id' },
  INCIDENT: { prefix: 'INC', padding: 3, table: 'incident', pk: 'incident_id' },
  TRANSFER: { prefix: 'TRF', padding: 3, table: 'prison_transfer', pk: 'transfer_id' },
  COURT_CASE: { prefix: 'LGC', padding: 3, table: 'courtcase', pk: 'case_id' },
  COURT_HEARING: { prefix: 'HGR', padding: 3, table: 'courthearing', pk: 'hearing_id' },
  LEGAL_DOCUMENT: { prefix: 'LDO', padding: 3, table: 'legal_document', pk: 'document_id' },
  MEDICAL_RECORD: { prefix: 'MED', padding: 3, table: 'medicalrecord', pk: 'medical_record_id' },
  REHAB_PROGRAMME: { prefix: 'RBG', padding: 3, table: 'rehabilitationprogram', pk: 'program_id' },
  PROGRAMME_ENROLLMENT: { prefix: 'REN', padding: 3, table: 'programenrollment', pk: 'enrollment_id' },
  REPORT: { prefix: 'RPT', padding: 3, table: 'reports', pk: 'report_id' },
  AUDIT_LOG: { prefix: 'AUD', padding: 3, table: 'audit_logs', pk: 'log_id' },
  ACTIVATION_TOKEN: { prefix: 'ACT', padding: 3, table: 'account_activation_tokens', pk: 'token_id' },
  PASSWORD_RESET: { prefix: 'PWR', padding: 3, table: 'password_reset_tokens', pk: 'reset_id' },
  MFA_RECOVERY: { prefix: 'MRC', padding: 3, table: 'mfa_recovery_codes', pk: 'code_id' },
  EMAIL_OUTBOX: { prefix: 'EML', padding: 3, table: 'email_outbox', pk: 'id' }
};

/**
 * Format a number into standard uppercase prefixed ID: e.g. formatCode('INM', 1, 3) -> 'INM001'
 */
function formatCode(prefix, num, padding = 3) {
  const numStr = String(num);
  return `${prefix}${numStr.padStart(Math.max(padding, numStr.length), '0')}`;
}

function resolveEntityConfig(entityName) {
  const normEntity = String(entityName || '').toUpperCase().replace(/\s+/g, '_');
  if (ENTITY_CONFIG[normEntity]) {
    return { entityName: normEntity, ...ENTITY_CONFIG[normEntity] };
  }

  const lowerName = String(entityName || '').toLowerCase();
  for (const key of Object.keys(ENTITY_CONFIG)) {
    if (ENTITY_CONFIG[key].table.toLowerCase() === lowerName) {
      return { entityName: key, ...ENTITY_CONFIG[key] };
    }
  }

  return {
    entityName: normEntity,
    prefix: normEntity.slice(0, 3),
    padding: 3,
    table: normEntity.toLowerCase(),
    pk: 'id'
  };
}

/**
 * Ensures the centralized `id_sequences` row exists for an entity, initialized
 * from the live table's current maximum numeric suffix.
 */
async function ensureSequenceRow(conn, conf) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS id_sequences (
      entity_name VARCHAR(64) NOT NULL PRIMARY KEY,
      table_name VARCHAR(64) NOT NULL,
      pk_column VARCHAR(64) NOT NULL,
      prefix VARCHAR(20) NOT NULL,
      next_number BIGINT UNSIGNED NOT NULL DEFAULT 1,
      padding INT NOT NULL DEFAULT 3,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_id_sequences_table (table_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  const prefixLen = conf.prefix.length;
  const [maxRows] = await conn.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(\`${conf.pk}\`, ${prefixLen + 1}) AS UNSIGNED)), 0) AS max_val
     FROM \`${conf.table}\`
     WHERE \`${conf.pk}\` LIKE ? AND SUBSTRING(\`${conf.pk}\`, ${prefixLen + 1}) REGEXP '^[0-9]+$'`,
    [`${conf.prefix}%`]
  );
  const initialNext = Number(maxRows[0]?.max_val || 0) + 1;

  await conn.query(
    `INSERT IGNORE INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [conf.entityName, conf.table, conf.pk, conf.prefix, initialNext, conf.padding]
  );
}

/**
 * Atomically allocates and commits the next unique, sequential primary key ID
 * from the centralized `id_sequences` table using row-level FOR UPDATE locking.
 * Safe across parallel requests, multiple concurrent transactions, and manual DB rows.
 *
 * @param {string} entityName - e.g. 'INMATE', 'STAFF', 'USER_ACCOUNT', 'INCIDENT', etc.
 * @param {Object} [_dbConn] - Kept for signature compatibility; sequence uses autonomous tx
 * @returns {Promise<string>} Generated unique string ID (e.g. 'INM019', 'STF008', 'USR007')
 */
async function generateNextCode(entityName, _dbConn = null) {
  const conf = resolveEntityConfig(entityName);
  const sPool = getSequencePool();
  const conn = await sPool.getConnection();

  try {
    await conn.beginTransaction();

    let [seqRows] = await conn.query(
      'SELECT table_name, pk_column, prefix, next_number, padding FROM id_sequences WHERE entity_name = ? FOR UPDATE',
      [conf.entityName]
    );

    if (seqRows.length === 0) {
      await ensureSequenceRow(conn, conf);
      [seqRows] = await conn.query(
        'SELECT table_name, pk_column, prefix, next_number, padding FROM id_sequences WHERE entity_name = ? FOR UPDATE',
        [conf.entityName]
      );
    }

    const row = seqRows[0];
    const targetTable = row.table_name || conf.table;
    const targetPk = row.pk_column || conf.pk;
    const prefix = row.prefix;
    const padding = Number(row.padding) || 3;
    let candidateNum = Number(row.next_number);
    let candidateId = formatCode(prefix, candidateNum, padding);

    // Self-healing O(1) guard in case a row was inserted directly into SQL bypassing the service
    const [collision] = await conn.query(
      `SELECT 1 FROM \`${targetTable}\` WHERE \`${targetPk}\` = ? LIMIT 1`,
      [candidateId]
    );

    if (collision.length > 0) {
      const prefixLen = prefix.length;
      const [maxRows] = await conn.query(
        `SELECT COALESCE(MAX(CAST(SUBSTRING(\`${targetPk}\`, ${prefixLen + 1}) AS UNSIGNED)), 0) AS max_val
         FROM \`${targetTable}\`
         WHERE \`${targetPk}\` LIKE ? AND SUBSTRING(\`${targetPk}\`, ${prefixLen + 1}) REGEXP '^[0-9]+$'`,
        [`${prefix}%`]
      );
      candidateNum = Math.max(candidateNum, Number(maxRows[0]?.max_val || 0)) + 1;
      candidateId = formatCode(prefix, candidateNum, padding);
    }

    await conn.query(
      'UPDATE id_sequences SET next_number = ? WHERE entity_name = ?',
      [candidateNum + 1, conf.entityName]
    );

    await conn.commit();
    return candidateId;
  } catch (err) {
    try {
      await conn.rollback();
    } catch (_) {}
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Re-synchronizes an entity's sequence counter strictly to live MAX(numeric_suffix) + 1.
 * Intended for post-cleanup / maintenance use only; never resets non-empty tables to 001.
 */
async function syncSequence(entityName) {
  const conf = resolveEntityConfig(entityName);
  const sPool = getSequencePool();
  const conn = await sPool.getConnection();
  try {
    await conn.beginTransaction();
    await ensureSequenceRow(conn, conf);
    const prefixLen = conf.prefix.length;
    const [maxRows] = await conn.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(\`${conf.pk}\`, ${prefixLen + 1}) AS UNSIGNED)), 0) AS max_val
       FROM \`${conf.table}\`
       WHERE \`${conf.pk}\` LIKE ? AND SUBSTRING(\`${conf.pk}\`, ${prefixLen + 1}) REGEXP '^[0-9]+$'`,
      [`${conf.prefix}%`]
    );
    const nextNum = Number(maxRows[0]?.max_val || 0) + 1;
    await conn.query(
      'UPDATE id_sequences SET next_number = ? WHERE entity_name = ?',
      [nextNum, conf.entityName]
    );
    await conn.commit();
    return nextNum;
  } catch (err) {
    try { await conn.rollback(); } catch (_) {}
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Universal code formatter for entities.
 * Ensures consistent presentation across frontend and reports.
 *
 * @param {string} entity - Entity key or prefix
 * @param {number|string} id - The ID or existing code
 * @param {number} [padding=3] - Minimum digits
 * @returns {string} Human-readable formatted ID
 */
function toFormattedId(entity, id, padding = 3) {
  if (id === null || id === undefined) return '—';
  const strId = String(id).trim();
  const norm = entity.toUpperCase().replace(/\s+/g, '_');
  const conf = ENTITY_CONFIG[norm];
  const targetPrefix = conf ? conf.prefix : norm;

  if (strId.startsWith(targetPrefix)) {
    return strId;
  }

  if (/^\d+$/.test(strId)) {
    return formatCode(targetPrefix, Number(strId), padding);
  }

  return strId;
}

module.exports = {
  generateNextCode,
  generateNextId: generateNextCode,
  generateCustomId: generateNextCode,
  syncSequence,
  closeSequencePool,
  formatCode,
  toFormattedId,
  ENTITY_CONFIG
};
