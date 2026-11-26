'use strict';

const pool = require('../config/database');

/**
 * Standard ID prefixes and configurations for all supported entities
 */
const ENTITY_CONFIG = {
  INMATE: { prefix: 'IN', padding: 3, table: 'inmate', col: 'inmate_number' },
  STAFF: { prefix: 'ST', padding: 3, table: 'staff', col: 'staff_number' },
  USER_ACCOUNT: { prefix: 'UA', padding: 3, table: 'useraccount', col: 'user_code' },
  PRISON: { prefix: 'PR', padding: 3, table: 'prison', col: 'prison_code' },
  CELL: { prefix: 'CL', padding: 3, table: 'cell', col: 'cell_number' },
  VISITOR: { prefix: 'VI', padding: 3, table: 'visitor', col: 'visitor_number' },
  VISIT: { prefix: 'VR', padding: 3, table: 'visit', col: 'visitor_pass_number' },
  INCIDENT: { prefix: 'IC', padding: 3, table: 'incident', col: 'incident_code' },
  TRANSFER: { prefix: 'TR', padding: 3, table: 'prison_transfer', col: 'transfer_reference' },
  COURT_CASE: { prefix: 'CC', padding: 3, table: 'courtcase', col: 'case_number' },
  COURT_HEARING: { prefix: 'CH', padding: 3, table: 'courthearing', col: 'hearing_code' },
  LEGAL_DOCUMENT: { prefix: 'LD', padding: 3, table: 'legal_document', col: 'document_reference' },
  MEDICAL_RECORD: { prefix: 'MR', padding: 3, table: 'medicalrecord', col: 'record_reference' },
  MEDICAL_TREATMENT: { prefix: 'MT', padding: 3, table: 'medical_treatment', col: 'treatment_reference' },
  REHAB_PROGRAMME: { prefix: 'RBP', padding: 3, table: 'rehabilitationprogram', col: 'program_code' },
  PROGRAMME_ENROLLMENT: { prefix: 'RE', padding: 3, table: 'programenrollment', col: 'enrollment_code' },
  REPORT: { prefix: 'REP', padding: 3, table: 'reports', col: 'report_code' },
  AUDIT_LOG: { prefix: 'AL', padding: 3, table: 'audit_logs', col: 'log_code' }
};

/**
 * Format a number into standard uppercase prefixed ID: e.g. formatCode('IN', 1, 3) -> 'IN001'
 */
function formatCode(prefix, num, padding = 3) {
  return `${prefix}${String(num).padStart(padding, '0')}`;
}

/**
 * Atomically generates the next unique formatted code for an entity type using MySQL row locks.
 * Supports passing an existing database transaction connection, or uses a dedicated connection.
 *
 * @param {string} entityName - e.g. 'INMATE', 'STAFF', 'USER_ACCOUNT', 'INCIDENT', etc.
 * @param {Object} [dbConn] - Optional active transaction connection
 * @returns {Promise<string>} The generated formatted code (e.g. 'IN016')
 */
async function generateNextCode(entityName, dbConn = null) {
  const normEntity = entityName.toUpperCase().replace(/\s+/g, '_');
  const conn = dbConn || await pool.getConnection();
  const ownsConnection = !dbConn;

  try {
    if (ownsConnection) {
      await conn.beginTransaction();
    }

    // 1. Lock sequence row FOR UPDATE
    const [rows] = await conn.query(
      `SELECT sequence_id, prefix, next_number, padding 
       FROM id_sequences 
       WHERE entity_name = ? 
       FOR UPDATE`,
      [normEntity]
    );

    let prefix, nextNum, padding;

    if (rows.length === 0) {
      // Initialize sequence if not found
      const fallback = ENTITY_CONFIG[normEntity] || { prefix: normEntity.slice(0, 3), padding: 3 };
      prefix = fallback.prefix;
      nextNum = 1;
      padding = fallback.padding || 3;

      await conn.query(
        `INSERT INTO id_sequences (entity_name, prefix, next_number, padding)
         VALUES (?, ?, ?, ?)`,
        [normEntity, prefix, nextNum + 1, padding]
      );
    } else {
      prefix = rows[0].prefix;
      nextNum = Number(rows[0].next_number);
      padding = Number(rows[0].padding || 3);

      // Increment sequence
      await conn.query(
        `UPDATE id_sequences 
         SET next_number = next_number + 1, updated_at = NOW() 
         WHERE sequence_id = ?`,
        [rows[0].sequence_id]
      );
    }

    if (ownsConnection) {
      await conn.commit();
    }

    return formatCode(prefix, nextNum, padding);
  } catch (error) {
    if (ownsConnection) {
      await conn.rollback();
    }
    throw error;
  } finally {
    if (ownsConnection) {
      conn.release();
    }
  }
}

/**
 * Universal code formatter for entities that have an internal numeric ID or existing code.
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

  // If already starts with an uppercase alphabetical prefix, check if it fits the format
  const norm = entity.toUpperCase().replace(/\s+/g, '_');
  const conf = ENTITY_CONFIG[norm];
  const targetPrefix = conf ? conf.prefix : norm;

  if (strId.startsWith(targetPrefix)) {
    return strId;
  }

  // If it's a numeric ID, format it: e.g. 1 -> IN001
  if (/^\d+$/.test(strId)) {
    return formatCode(targetPrefix, Number(strId), padding);
  }

  return strId;
}

module.exports = {
  generateNextCode,
  formatCode,
  toFormattedId,
  ENTITY_CONFIG
};
