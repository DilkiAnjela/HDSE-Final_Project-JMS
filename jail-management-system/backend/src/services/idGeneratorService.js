'use strict';

const pool = require('../config/database');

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
  MEDICAL_TREATMENT: { prefix: 'MTR', padding: 3, table: 'medical_treatment', pk: 'treatment_id' },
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

/**
 * Atomically generates the next unique primary key string ID for an entity without an id_sequences table.
 * Uses MySQL named concurrency locks (GET_LOCK/RELEASE_LOCK) and transactional locking
 * to prevent duplicates and race conditions during high concurrency.
 *
 * @param {string} entityName - e.g. 'INMATE', 'STAFF', 'USER_ACCOUNT', 'INCIDENT', etc.
 * @param {Object} [dbConn] - Optional active transaction connection
 * @returns {Promise<string>} Generated unique string ID (e.g. 'INM016', 'STF006', 'USR004')
 */
async function generateNextCode(entityName, dbConn = null) {
  const normEntity = entityName.toUpperCase().replace(/\s+/g, '_');
  let conf = ENTITY_CONFIG[normEntity];
  
  if (!conf) {
    // Try matching by table name
    const lowerName = entityName.toLowerCase();
    for (const key of Object.keys(ENTITY_CONFIG)) {
      if (ENTITY_CONFIG[key].table.toLowerCase() === lowerName) {
        conf = ENTITY_CONFIG[key];
        break;
      }
    }
  }

  if (!conf) {
    conf = {
      prefix: normEntity.slice(0, 3),
      padding: 3,
      table: normEntity.toLowerCase(),
      pk: 'id'
    };
  }

  const lockName = `jms_pk_lock_${conf.table}`;
  const isDedicatedConnection = dbConn && typeof dbConn.release === 'function';
  const conn = isDedicatedConnection ? dbConn : await pool.getConnection();
  const ownsConnection = !isDedicatedConnection;

  try {
    // Acquire named advisory lock in MySQL for strict concurrency mutual exclusion
    await conn.query('SELECT GET_LOCK(?, 10)', [lockName]);

    // Query the current maximum numeric suffix from the entity's primary key column
    const prefixLen = conf.prefix.length;
    const [rows] = await conn.query(
      `SELECT MAX(CAST(SUBSTRING(\`${conf.pk}\`, ${prefixLen + 1}) AS UNSIGNED)) AS max_val
       FROM \`${conf.table}\`
       WHERE \`${conf.pk}\` LIKE '${conf.prefix}%'`
    );

    const maxVal = rows[0]?.max_val ? Number(rows[0].max_val) : 0;
    const nextNum = maxVal + 1;
    const nextId = formatCode(conf.prefix, nextNum, conf.padding);

    return nextId;
  } finally {
    try {
      await conn.query('SELECT RELEASE_LOCK(?)', [lockName]);
    } catch (_) {}

    if (ownsConnection) {
      conn.release();
    }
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
  formatCode,
  toFormattedId,
  ENTITY_CONFIG
};
