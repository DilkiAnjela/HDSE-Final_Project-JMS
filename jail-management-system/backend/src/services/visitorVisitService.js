'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');
const AppError = require('../utils/AppError');

const VALID_ID_TYPES = ['NIC', 'PASSPORT', 'DRIVING_LICENCE'];
const VALID_VISITOR_STATUSES = ['ACTIVE', 'INACTIVE'];
const VALID_VERIFICATION_STATUSES = ['PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'];
const VALID_VISIT_STATUSES = ['PENDING', 'APPROVED', 'CANCELLED', 'CHECKED_IN', 'COMPLETED', 'REJECTED'];

const VISIT_SELECT_SQL = `
  SELECT
    v.visit_id,
    v.visitor_id,
    v.inmate_id,
    v.prison_id,
    v.visit_type,
    DATE_FORMAT(v.visit_date, '%Y-%m-%d') AS visit_date,
    TIME_FORMAT(v.visit_time, '%H:%i:%s') AS visit_time,
    DATE_FORMAT(v.booking_date, '%Y-%m-%d %H:%i:%s') AS booking_date,
    DATE_FORMAT(v.check_in_time, '%Y-%m-%d %H:%i:%s') AS check_in_time,
    DATE_FORMAT(v.check_out_time, '%Y-%m-%d %H:%i:%s') AS check_out_time,
    v.visitor_pass_number,
    v.visit_status,
    v.recorded_by,
    vis.visitor_number,
    vis.full_name AS visitor_name,
    vis.identification_type,
    vis.identification_number,
    vis.address AS visitor_address,
    vis.phone AS visitor_phone,
    vis.relationship_to_inmate,
    vis.verification_status AS visitor_verification_status,
    vis.status AS visitor_status,
    i.inmate_number,
    i.full_name AS inmate_name,
    i.inmate_status,
    p.prison_code,
    p.prison_name,
    p.district AS prison_district
  FROM visit v
  JOIN visitor vis ON v.visitor_id = vis.visitor_id
  JOIN inmate i ON v.inmate_id = i.inmate_id
  LEFT JOIN prison p ON v.prison_id = p.prison_id
`;

function normalizeIdentificationType(idType) {
  const upper = String(idType || 'NIC').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (upper === 'DRIVING_LICENSE' || upper === 'DRIVERS_LICENCE' || upper === 'DRIVERS_LICENSE') {
    return 'DRIVING_LICENCE';
  }
  if (VALID_ID_TYPES.includes(upper)) return upper;
  return 'NIC';
}

function normalizeVisitTime(timeStr) {
  const trimmed = String(timeStr || '').trim();
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`;
  return trimmed;
}

function toIsoDateOnly(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).slice(0, 10);
}

function extractPrisonShortCode(prison) {
  const code = String(prison?.prison_code || '').trim();
  const parts = code.split('-').filter(Boolean);
  if (parts.length >= 2 && /^[A-Za-z]{2,6}$/.test(parts[1])) {
    return parts[1].toUpperCase();
  }
  const letters = String(prison?.prison_name || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  return letters || 'PRN';
}

/**
 * Resolves an inmate's current prison from inmate.prison_id, active cell assignment,
 * and completed transfer records in prison_transfer.
 */
async function resolveInmateCurrentPrison(conn, inmateRow) {
  if (!inmateRow) return { prisonId: null, source: 'NONE' };

  const [completedTransfers] = await conn.query(
    `SELECT transfer_id, from_prison_id, to_prison_id,
            DATE_FORMAT(COALESCE(scheduled_date, request_date), '%Y-%m-%d') AS effective_date
     FROM prison_transfer
     WHERE inmate_id = ? AND transfer_status = 'COMPLETED'
     ORDER BY COALESCE(scheduled_date, request_date) DESC, transfer_id DESC
     LIMIT 1`,
    [inmateRow.inmate_id]
  );

  const [activeCells] = await conn.query(
    `SELECT c.prison_id
     FROM cell_assignment ca
     JOIN cell c ON ca.cell_id = c.cell_id
     WHERE ca.inmate_id = ? AND ca.status = 'ACTIVE'
     LIMIT 1`,
    [inmateRow.inmate_id]
  );

  const admissionDateStr = toIsoDateOnly(inmateRow.admission_date);
  const latestTransfer = completedTransfers[0];

  if (
    latestTransfer &&
    latestTransfer.to_prison_id &&
    (!admissionDateStr || !latestTransfer.effective_date || latestTransfer.effective_date >= admissionDateStr) &&
    (!inmateRow.prison_id || inmateRow.prison_id === latestTransfer.from_prison_id || inmateRow.prison_id === latestTransfer.to_prison_id)
  ) {
    return { prisonId: latestTransfer.to_prison_id, source: 'TRANSFER' };
  }

  if (activeCells[0]?.prison_id) {
    return { prisonId: activeCells[0].prison_id, source: 'CELL_ASSIGNMENT' };
  }

  return { prisonId: inmateRow.prison_id || null, source: 'INMATE_RECORD' };
}

async function generateUniqueVisitorNumber(conn, visitorId) {
  let num = parseInt(String(visitorId).replace(/\D/g, ''), 10) || 1;
  while (true) {
    const candidate = `VIS-${String(num).padStart(3, '0')}`;
    const [existing] = await conn.query(
      'SELECT 1 FROM visitor WHERE visitor_number = ? LIMIT 1',
      [candidate]
    );
    if (existing.length === 0) return candidate;
    num += 1;
  }
}

async function generateUniquePassNumber(conn, visitId, prisonRow) {
  const shortCode = extractPrisonShortCode(prisonRow);
  const visitDigits = parseInt(String(visitId).replace(/\D/g, ''), 10) || 1;
  let seq = 800 + visitDigits;

  while (true) {
    const candidate = `PASS-${shortCode}-${String(seq).padStart(3, '0')}`;
    const [existing] = await conn.query(
      'SELECT 1 FROM visit WHERE visitor_pass_number = ? LIMIT 1 FOR UPDATE',
      [candidate]
    );
    if (existing.length === 0) return candidate;
    seq += 1;
  }
}

function getSafeIntRecordedBy(staffUser) {
  // visit.recorded_by is INT NULL while user_id/staff_id are VARCHAR(30) (e.g. 'USR001').
  // Only store when strictly numeric to avoid schema type mismatch.
  const raw = staffUser?.userId;
  if (typeof raw === 'number' && Number.isInteger(raw)) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw)) return Number(raw);
  return null;
}

/* ============================================================================
 * 1. VISITOR MANAGEMENT OPERATIONS
 * ========================================================================== */

async function listVisitors({
  search = '',
  status = '',
  verificationStatus = '',
  identificationType = ''
} = {}) {
  const where = ['1=1'];
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    where.push(
      '(vis.full_name LIKE ? OR vis.visitor_number LIKE ? OR vis.identification_number LIKE ? OR vis.phone LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  if (status && status.trim()) {
    where.push('vis.status = ?');
    params.push(status.trim().toUpperCase());
  }

  if (verificationStatus && verificationStatus.trim()) {
    where.push('vis.verification_status = ?');
    params.push(verificationStatus.trim().toUpperCase());
  }

  if (identificationType && identificationType.trim()) {
    where.push('vis.identification_type = ?');
    params.push(normalizeIdentificationType(identificationType));
  }

  const [rows] = await pool.query(
    `SELECT
       vis.visitor_id,
       vis.visitor_number,
       vis.full_name,
       vis.identification_type,
       vis.identification_number,
       vis.address,
       vis.phone,
       vis.relationship_to_inmate,
       vis.verification_status,
       vis.status,
       COUNT(v.visit_id) AS total_visits,
       MAX(DATE_FORMAT(v.visit_date, '%Y-%m-%d')) AS last_visit_date
     FROM visitor vis
     LEFT JOIN visit v ON vis.visitor_id = v.visitor_id
     WHERE ${where.join(' AND ')}
     GROUP BY
       vis.visitor_id, vis.visitor_number, vis.full_name, vis.identification_type,
       vis.identification_number, vis.address, vis.phone, vis.relationship_to_inmate,
       vis.verification_status, vis.status
     ORDER BY vis.visitor_id DESC`,
    params
  );

  return rows;
}

async function getVisitorById(visitorId) {
  const [rows] = await pool.query(
    `SELECT
       visitor_id, visitor_number, full_name, identification_type,
       identification_number, address, phone, relationship_to_inmate,
       verification_status, status
     FROM visitor
     WHERE visitor_id = ?`,
    [visitorId]
  );

  if (rows.length === 0) {
    throw AppError.notFound('Visitor record not found.');
  }

  const visits = await getVisitorVisitHistory(visitorId, true);

  return {
    ...rows[0],
    visits
  };
}

async function createVisitor({ visitorData, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const idType = normalizeIdentificationType(visitorData.identification_type);
    const idNumber = String(visitorData.identification_number).trim().toUpperCase();

    const [duplicates] = await connection.query(
      'SELECT visitor_id FROM visitor WHERE UPPER(TRIM(identification_number)) = ? LIMIT 1 FOR UPDATE',
      [idNumber]
    );
    if (duplicates.length > 0) {
      throw AppError.conflict(
        'A visitor with this identification number is already registered.',
        'DUPLICATE_VISITOR',
        [{ field: 'identification_number', message: 'A visitor with this identification number is already registered.' }]
      );
    }

    const visitorId = await generateNextCode('VISITOR', connection);
    const visitorNumber = await generateUniqueVisitorNumber(connection, visitorId);

    await connection.execute(
      `INSERT INTO visitor (
        visitor_id, visitor_number, full_name, identification_type, identification_number,
        address, phone, relationship_to_inmate, verification_status, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 'ACTIVE')`,
      [
        visitorId,
        visitorNumber,
        visitorData.full_name.trim(),
        idType,
        idNumber,
        visitorData.address ? visitorData.address.trim() : null,
        visitorData.phone ? visitorData.phone.trim() : null,
        visitorData.relationship_to_inmate ? visitorData.relationship_to_inmate.trim() : null
      ]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISITOR_REGISTERED',
      ipAddress,
      userAgent,
      details: {
        visitorId,
        visitorNumber,
        fullName: visitorData.full_name.trim(),
        identificationType: idType,
        verificationStatus: 'PENDING'
      }
    });

    const [created] = await pool.query(
      `SELECT visitor_id, visitor_number, full_name, identification_type, identification_number,
              address, phone, relationship_to_inmate, verification_status, status
       FROM visitor WHERE visitor_id = ?`,
      [visitorId]
    );
    return created[0];
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function updateVisitor({ visitorId, updateData, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      'SELECT * FROM visitor WHERE visitor_id = ? FOR UPDATE',
      [visitorId]
    );
    if (existingRows.length === 0) {
      throw AppError.notFound('Visitor record not found.');
    }
    const existing = existingRows[0];

    const idType = normalizeIdentificationType(updateData.identification_type || existing.identification_type);
    const idNumber = String(updateData.identification_number || existing.identification_number).trim().toUpperCase();

    const [duplicates] = await connection.query(
      'SELECT visitor_id FROM visitor WHERE UPPER(TRIM(identification_number)) = ? AND visitor_id <> ? LIMIT 1',
      [idNumber, visitorId]
    );
    if (duplicates.length > 0) {
      throw AppError.conflict(
        'Another visitor is already registered with this identification number.',
        'DUPLICATE_VISITOR',
        [{ field: 'identification_number', message: 'Another visitor already uses this identification number.' }]
      );
    }

    const idChanged =
      idType !== normalizeIdentificationType(existing.identification_type) ||
      idNumber !== String(existing.identification_number).trim().toUpperCase();

    const nextVerificationStatus = idChanged ? 'PENDING' : existing.verification_status;

    await connection.execute(
      `UPDATE visitor
       SET full_name = ?,
           identification_type = ?,
           identification_number = ?,
           address = ?,
           phone = ?,
           relationship_to_inmate = ?,
           verification_status = ?
       WHERE visitor_id = ?`,
      [
        updateData.full_name.trim(),
        idType,
        idNumber,
        updateData.address !== undefined ? (updateData.address ? updateData.address.trim() : null) : existing.address,
        updateData.phone !== undefined ? (updateData.phone ? updateData.phone.trim() : null) : existing.phone,
        updateData.relationship_to_inmate !== undefined
          ? (updateData.relationship_to_inmate ? updateData.relationship_to_inmate.trim() : null)
          : existing.relationship_to_inmate,
        nextVerificationStatus,
        visitorId
      ]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISITOR_UPDATED',
      ipAddress,
      userAgent,
      details: {
        visitorId,
        idChanged,
        verificationStatus: nextVerificationStatus
      }
    });

    const [updated] = await pool.query(
      `SELECT visitor_id, visitor_number, full_name, identification_type, identification_number,
              address, phone, relationship_to_inmate, verification_status, status
       FROM visitor WHERE visitor_id = ?`,
      [visitorId]
    );
    return updated[0];
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function updateVisitorStatus({ visitorId, status, staffUser, ipAddress, userAgent }) {
  const normalizedStatus = String(status || '').trim().toUpperCase();
  if (!VALID_VISITOR_STATUSES.includes(normalizedStatus)) {
    throw AppError.validation('Invalid visitor status.', [{ field: 'status', message: 'Status must be ACTIVE or INACTIVE.' }]);
  }

  const [existing] = await pool.query('SELECT visitor_id, status FROM visitor WHERE visitor_id = ?', [visitorId]);
  if (existing.length === 0) {
    throw AppError.notFound('Visitor record not found.');
  }

  await pool.execute('UPDATE visitor SET status = ? WHERE visitor_id = ?', [normalizedStatus, visitorId]);

  await logAuditEvent({
    userId: staffUser.userId,
    actionType: 'VISITOR_STATUS_UPDATED',
    ipAddress,
    userAgent,
    details: { visitorId, previousStatus: existing[0].status, newStatus: normalizedStatus }
  });

  const [updated] = await pool.query(
    `SELECT visitor_id, visitor_number, full_name, identification_type, identification_number,
            address, phone, relationship_to_inmate, verification_status, status
     FROM visitor WHERE visitor_id = ?`,
    [visitorId]
  );
  return updated[0];
}

async function updateVisitorVerification({
  visitorId,
  verificationStatus,
  documentInspected = false,
  detailsMatched = false,
  documentExpiryDate = null,
  remarks = null,
  staffUser,
  ipAddress,
  userAgent
}) {
  const normalized = String(verificationStatus || '').trim().toUpperCase();
  if (!VALID_VERIFICATION_STATUSES.includes(normalized)) {
    throw AppError.validation('Invalid verification status.', [
      { field: 'verification_status', message: 'Verification status must be PENDING, VERIFIED, REJECTED, or EXPIRED.' }
    ]);
  }

  if (normalized === 'VERIFIED' && (!documentInspected || !detailsMatched)) {
    throw AppError.validation(
      'Physical document inspection and detail match confirmation are required to mark a visitor as VERIFIED.',
      [
        {
          field: 'document_inspected',
          message: 'Confirm original identification document inspection and matching details.'
        }
      ]
    );
  }

  if (normalized === 'EXPIRED') {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (!documentExpiryDate || String(documentExpiryDate).slice(0, 10) >= todayStr) {
      throw AppError.validation(
        'A past identification document expiry date is required to mark verification status as EXPIRED.',
        [
          {
            field: 'document_expiry_date',
            message: 'Document expiry date must be earlier than today.'
          }
        ]
      );
    }
  }

  const [existing] = await pool.query(
    'SELECT visitor_id, visitor_number, full_name, identification_type, identification_number, verification_status FROM visitor WHERE visitor_id = ?',
    [visitorId]
  );
  if (existing.length === 0) {
    throw AppError.notFound('Visitor record not found.');
  }

  await pool.execute('UPDATE visitor SET verification_status = ? WHERE visitor_id = ?', [normalized, visitorId]);

  await logAuditEvent({
    userId: staffUser.userId,
    actionType: 'VISITOR_VERIFICATION_UPDATED',
    ipAddress,
    userAgent,
    details: {
      visitorId,
      visitorNumber: existing[0].visitor_number,
      identificationType: existing[0].identification_type,
      previousVerificationStatus: existing[0].verification_status,
      newVerificationStatus: normalized,
      documentInspected: Boolean(documentInspected),
      detailsMatched: Boolean(detailsMatched),
      documentExpiryDate: documentExpiryDate || null,
      remarks: remarks || null
    }
  });

  const [updated] = await pool.query(
    `SELECT visitor_id, visitor_number, full_name, identification_type, identification_number,
            address, phone, relationship_to_inmate, verification_status, status
     FROM visitor WHERE visitor_id = ?`,
    [visitorId]
  );
  return updated[0];
}

async function getVisitorVisitHistory(visitorId, skipExistsCheck = false) {
  if (!skipExistsCheck) {
    const [exists] = await pool.query('SELECT visitor_id FROM visitor WHERE visitor_id = ?', [visitorId]);
    if (exists.length === 0) {
      throw AppError.notFound('Visitor record not found.');
    }
  }

  const [rows] = await pool.query(
    `${VISIT_SELECT_SQL}
     WHERE v.visitor_id = ?
     ORDER BY v.visit_date DESC, v.visit_time DESC, v.visit_id DESC`,
    [visitorId]
  );
  return rows;
}

/* ============================================================================
 * 2. VISIT MANAGEMENT & VISITOR PASS OPERATIONS
 * ========================================================================== */

async function getVisitFormLookups() {
  const [prisons] = await pool.query(
    `SELECT prison_id, prison_code, prison_name, prison_type, district, status
     FROM prison
     WHERE status = 'ACTIVE'
     ORDER BY prison_name ASC`
  );
  const prisonMap = new Map(prisons.map((p) => [p.prison_id, p]));

  const [visitors] = await pool.query(
    `SELECT visitor_id, visitor_number, full_name, identification_type, identification_number,
            phone, relationship_to_inmate, verification_status, status
     FROM visitor
     WHERE status = 'ACTIVE'
     ORDER BY full_name ASC`
  );

  const [inmateRows] = await pool.query(
    `SELECT inmate_id, inmate_number, full_name, prison_id, cell_id, admission_date, inmate_status
     FROM inmate
     WHERE inmate_status = 'ACTIVE'
     ORDER BY full_name ASC`
  );

  const inmates = [];
  for (const inm of inmateRows) {
    const resolved = await resolveInmateCurrentPrison(pool, inm);
    const pInfo = resolved.prisonId ? prisonMap.get(resolved.prisonId) : null;
    inmates.push({
      inmate_id: inm.inmate_id,
      inmate_number: inm.inmate_number,
      full_name: inm.full_name,
      inmate_status: inm.inmate_status,
      current_prison_id: resolved.prisonId,
      current_prison_name: pInfo ? pInfo.prison_name : null,
      prison_source: resolved.source
    });
  }

  return { prisons, visitors, inmates };
}

async function listVisits({
  search = '',
  visitDate = '',
  prisonId = '',
  inmateId = '',
  visitorId = '',
  visitStatus = '',
  visitType = '',
  verificationStatus = ''
} = {}) {
  const where = ['1=1'];
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    where.push(
      `(v.visit_id LIKE ? OR v.visitor_pass_number LIKE ? OR vis.full_name LIKE ? OR vis.visitor_number LIKE ?
        OR vis.identification_number LIKE ? OR i.full_name LIKE ? OR i.inmate_number LIKE ? OR p.prison_name LIKE ?)`
    );
    params.push(term, term, term, term, term, term, term, term);
  }

  if (visitDate && visitDate.trim()) {
    where.push('DATE(v.visit_date) = ?');
    params.push(visitDate.trim());
  }

  if (prisonId && prisonId.trim()) {
    where.push('v.prison_id = ?');
    params.push(prisonId.trim());
  }

  if (inmateId && inmateId.trim()) {
    where.push('v.inmate_id = ?');
    params.push(inmateId.trim());
  }

  if (visitorId && visitorId.trim()) {
    where.push('v.visitor_id = ?');
    params.push(visitorId.trim());
  }

  if (visitStatus && visitStatus.trim()) {
    where.push('v.visit_status = ?');
    params.push(visitStatus.trim().toUpperCase());
  }

  if (visitType && visitType.trim()) {
    where.push('v.visit_type = ?');
    params.push(visitType.trim());
  }

  if (verificationStatus && verificationStatus.trim()) {
    where.push('vis.verification_status = ?');
    params.push(verificationStatus.trim().toUpperCase());
  }

  const [rows] = await pool.query(
    `${VISIT_SELECT_SQL}
     WHERE ${where.join(' AND ')}
     ORDER BY v.visit_date DESC, v.visit_time DESC, v.visit_id DESC`,
    params
  );

  return rows;
}

async function getVisitById(visitId) {
  const [rows] = await pool.query(
    `${VISIT_SELECT_SQL} WHERE v.visit_id = ?`,
    [visitId]
  );
  if (rows.length === 0) {
    throw AppError.notFound('Visit record not found.');
  }
  return rows[0];
}

async function createVisit({ visitData, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Validate Prison
    const [prisonRows] = await connection.query(
      'SELECT * FROM prison WHERE prison_id = ?',
      [visitData.prison_id]
    );
    if (prisonRows.length === 0) {
      throw AppError.validation('Selected prison does not exist.', [
        { field: 'prison_id', message: 'Selected prison was not found.' }
      ]);
    }
    const selectedPrison = prisonRows[0];
    if (selectedPrison.status !== 'ACTIVE') {
      throw AppError.validation('Selected prison is not active.', [
        { field: 'prison_id', message: 'Selected prison is currently inactive.' }
      ]);
    }

    // 2. Validate Inmate
    const [inmateRows] = await connection.query(
      'SELECT * FROM inmate WHERE inmate_id = ? FOR UPDATE',
      [visitData.inmate_id]
    );
    if (inmateRows.length === 0) {
      throw AppError.validation('Selected inmate does not exist.', [
        { field: 'inmate_id', message: 'Selected inmate was not found.' }
      ]);
    }
    const inmate = inmateRows[0];
    if (inmate.inmate_status !== 'ACTIVE') {
      throw AppError.validation('Visits can only be booked for active inmates.', [
        { field: 'inmate_id', message: `Inmate status is ${inmate.inmate_status}; only ACTIVE inmates can receive visits.` }
      ]);
    }

    // 3. Validate Prison matches Inmate's Current Prison (including completed transfers)
    const resolvedPrison = await resolveInmateCurrentPrison(connection, inmate);
    if (resolvedPrison.prisonId && resolvedPrison.prisonId !== visitData.prison_id) {
      const [actualPRows] = await connection.query(
        'SELECT prison_name FROM prison WHERE prison_id = ?',
        [resolvedPrison.prisonId]
      );
      const actualName = actualPRows[0]?.prison_name || resolvedPrison.prisonId;
      throw AppError.validation(
        `Selected prison does not match the inmate's current prison (${actualName}).`,
        [
          {
            field: 'prison_id',
            message: `Prison mismatch: ${inmate.full_name} is currently housed at ${actualName} (${resolvedPrison.prisonId}).`
          }
        ]
      );
    }

    // 4. Identify returning visitor by (identification_type, identification_number) or register new visitor
    const idType = normalizeIdentificationType(visitData.identification_type);
    const idNumber = String(visitData.identification_number).trim().toUpperCase();
    const submittedName = visitData.full_name.trim();
    const submittedAddress = visitData.address ? visitData.address.trim() : null;
    const submittedPhone = visitData.phone ? visitData.phone.trim() : null;
    const submittedRel = visitData.relationship_to_inmate ? visitData.relationship_to_inmate.trim() : null;

    const [existingVisitorRows] = await connection.query(
      `SELECT * FROM visitor
       WHERE identification_type = ? AND UPPER(TRIM(identification_number)) = ?
       LIMIT 1 FOR UPDATE`,
      [idType, idNumber]
    );

    let visitorId;
    let visitorNumber;
    let isNewVisitor = false;

    if (existingVisitorRows.length > 0) {
      const existing = existingVisitorRows[0];
      if (existing.status !== 'ACTIVE') {
        throw AppError.validation('This visitor account is INACTIVE and cannot book visits.', [
          { field: 'identification_number', message: 'Visitor account is INACTIVE and blocked from booking visits.' }
        ]);
      }
      if (existing.verification_status === 'REJECTED') {
        throw AppError.validation('This visitor failed verification (REJECTED) and cannot book visits.', [
          { field: 'identification_number', message: 'Visitor verification status is REJECTED.' }
        ]);
      }

      visitorId = existing.visitor_id;
      visitorNumber = existing.visitor_number;

      // Preserve existing verification_status unless a name discrepancy requires fresh inspection
      const nameMatches = existing.full_name.trim().toLowerCase() === submittedName.toLowerCase();
      const nextName = nameMatches ? existing.full_name : submittedName;
      const nextVerificationStatus = nameMatches ? existing.verification_status : 'PENDING';
      const nextAddress = submittedAddress !== null ? submittedAddress : existing.address;
      const nextPhone = submittedPhone !== null ? submittedPhone : existing.phone;
      const nextRel = submittedRel !== null ? submittedRel : existing.relationship_to_inmate;

      await connection.execute(
        `UPDATE visitor
         SET full_name = ?, address = ?, phone = ?, relationship_to_inmate = ?, verification_status = ?
         WHERE visitor_id = ?`,
        [nextName, nextAddress, nextPhone, nextRel, nextVerificationStatus, visitorId]
      );
    } else {
      isNewVisitor = true;
      visitorId = await generateNextCode('VISITOR', connection);
      visitorNumber = await generateUniqueVisitorNumber(connection, visitorId);

      await connection.execute(
        `INSERT INTO visitor (
          visitor_id, visitor_number, full_name, identification_type, identification_number,
          address, phone, relationship_to_inmate, verification_status, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 'ACTIVE')`,
        [
          visitorId,
          visitorNumber,
          submittedName,
          idType,
          idNumber,
          submittedAddress,
          submittedPhone,
          submittedRel
        ]
      );
    }

    // 5. Prevent Duplicate Conflicting Bookings
    const normalizedTime = normalizeVisitTime(visitData.visit_time);
    const [conflicts] = await connection.query(
      `SELECT visit_id FROM visit
       WHERE visitor_id = ? AND inmate_id = ? AND visit_date = ? AND visit_time = ?
         AND visit_status NOT IN ('CANCELLED', 'REJECTED')
       LIMIT 1 FOR UPDATE`,
      [visitorId, visitData.inmate_id, visitData.visit_date, normalizedTime]
    );
    if (conflicts.length > 0) {
      throw AppError.conflict(
        'A visit is already booked for this visitor and inmate at the selected date and time.',
        'DUPLICATE_VISIT_BOOKING',
        [{ field: 'visit_time', message: 'Duplicate booking for this visitor, inmate, date, and time.' }]
      );
    }

    // 6. Generate Visit ID and Unique Visitor Pass Number atomically
    const visitId = await generateNextCode('VISIT', connection);
    const passNumber = await generateUniquePassNumber(connection, visitId, selectedPrison);
    const initialStatus =
      visitData.visit_status && ['PENDING', 'APPROVED'].includes(visitData.visit_status)
        ? visitData.visit_status
        : 'APPROVED';

    await connection.execute(
      `INSERT INTO visit (
        visit_id, visitor_id, inmate_id, prison_id, visit_type, visit_date, visit_time,
        booking_date, check_in_time, check_out_time, visitor_pass_number, visit_status, recorded_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NULL, NULL, ?, ?, ?)`,
      [
        visitId,
        visitorId,
        visitData.inmate_id,
        visitData.prison_id,
        visitData.visit_type,
        visitData.visit_date,
        normalizedTime,
        passNumber,
        initialStatus,
        getSafeIntRecordedBy(staffUser)
      ]
    );

    await connection.commit();

    if (isNewVisitor) {
      await logAuditEvent({
        userId: staffUser.userId,
        actionType: 'VISITOR_REGISTERED',
        ipAddress,
        userAgent,
        details: {
          visitorId,
          visitorNumber,
          fullName: submittedName,
          identificationType: idType,
          verificationStatus: 'PENDING'
        }
      });
    }

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISIT_BOOKED',
      ipAddress,
      userAgent,
      details: {
        visitId,
        visitorId,
        visitorNumber,
        visitorReused: !isNewVisitor,
        inmateId: visitData.inmate_id,
        prisonId: visitData.prison_id,
        visitType: visitData.visit_type,
        visitDate: visitData.visit_date,
        visitTime: normalizedTime,
        passNumber,
        visitStatus: initialStatus
      }
    });

    const createdVisit = await getVisitById(visitId);
    return {
      ...createdVisit,
      visitor_reused: !isNewVisitor
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Legacy compatibility handler for POST /api/officer/visitors when payload includes inmate_id
 * (preserves existing API test callers while keeping all validations & unique pass logic).
 */
async function registerVisitorLegacyCombined({ visitData, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const idType = normalizeIdentificationType(visitData.identification_type);
    const idNumber = String(visitData.identification_number).trim().toUpperCase();
    const visitorName = (visitData.full_name || visitData.visitor_name || '').trim();

    let visitorId;
    const [existingVisitors] = await connection.query(
      'SELECT visitor_id, full_name, status, verification_status FROM visitor WHERE UPPER(TRIM(identification_number)) = ? LIMIT 1 FOR UPDATE',
      [idNumber]
    );

    if (existingVisitors.length > 0) {
      visitorId = existingVisitors[0].visitor_id;
    } else {
      visitorId = await generateNextCode('VISITOR', connection);
      const visitorNumber = await generateUniqueVisitorNumber(connection, visitorId);
      await connection.execute(
        `INSERT INTO visitor (
          visitor_id, visitor_number, full_name, identification_type, identification_number,
          address, phone, relationship_to_inmate, verification_status, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 'ACTIVE')`,
        [
          visitorId,
          visitorNumber,
          visitorName || 'Registered Visitor',
          idType,
          idNumber,
          visitData.address || null,
          visitData.phone || null,
          visitData.relationship_to_inmate || visitData.relationship || null
        ]
      );
    }

    const [inmateRows] = await connection.query('SELECT * FROM inmate WHERE inmate_id = ? FOR UPDATE', [visitData.inmate_id]);
    if (inmateRows.length === 0) {
      throw AppError.validation('Referenced inmate does not exist.', [{ field: 'inmate_id', message: 'Inmate not found.' }]);
    }
    const inmate = inmateRows[0];
    const resolved = await resolveInmateCurrentPrison(connection, inmate);
    const targetPrisonId = visitData.prison_id || resolved.prisonId || 'PRN001';

    if (resolved.prisonId && targetPrisonId !== resolved.prisonId) {
      throw AppError.validation('Selected prison does not match the inmate\'s current prison.', [
        { field: 'prison_id', message: 'Selected prison does not match the inmate\'s current prison.' }
      ]);
    }

    const [prisonRows] = await connection.query('SELECT * FROM prison WHERE prison_id = ?', [targetPrisonId]);
    if (prisonRows.length === 0) {
      throw AppError.validation('Referenced prison does not exist.', [{ field: 'prison_id', message: 'Prison not found.' }]);
    }

    const visitId = await generateNextCode('VISIT', connection);
    const passNumber = await generateUniquePassNumber(connection, visitId, prisonRows[0]);
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 8);

    await connection.execute(
      `INSERT INTO visit (
        visit_id, visitor_id, inmate_id, prison_id, visit_type, visit_date, visit_time,
        booking_date, check_in_time, check_out_time, visitor_pass_number, visit_status, recorded_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NULL, NULL, ?, 'APPROVED', ?)`,
      [
        visitId,
        visitorId,
        visitData.inmate_id,
        targetPrisonId,
        visitData.visit_type || 'Family Visit',
        visitData.visit_date || today,
        normalizeVisitTime(visitData.visit_time || nowTime),
        passNumber,
        getSafeIntRecordedBy(staffUser)
      ]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISITOR_REGISTERED',
      ipAddress,
      userAgent,
      details: { visitorId, visitId, inmateId: visitData.inmate_id, passNumber, prisonId: targetPrisonId }
    });

    return {
      visitId,
      visitorId,
      passNumber,
      visitorName: visitorName || existingVisitors[0]?.full_name
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function updateVisit({ visitId, updateData, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query('SELECT * FROM visit WHERE visit_id = ? FOR UPDATE', [visitId]);
    if (rows.length === 0) {
      throw AppError.notFound('Visit record not found.');
    }
    const existing = rows[0];

    if (!['PENDING', 'APPROVED'].includes(existing.visit_status) || existing.check_in_time) {
      throw AppError.badRequest(
        `Visits in ${existing.visit_status} status cannot be modified.`
      );
    }

    const nextType = updateData.visit_type || existing.visit_type;
    const nextDate = updateData.visit_date || toIsoDateOnly(existing.visit_date);
    const nextTime = normalizeVisitTime(updateData.visit_time || existing.visit_time);

    const [conflicts] = await connection.query(
      `SELECT visit_id FROM visit
       WHERE visitor_id = ? AND inmate_id = ? AND visit_date = ? AND visit_time = ?
         AND visit_id <> ? AND visit_status NOT IN ('CANCELLED', 'REJECTED')
       LIMIT 1`,
      [existing.visitor_id, existing.inmate_id, nextDate, nextTime, visitId]
    );
    if (conflicts.length > 0) {
      throw AppError.conflict('Another active visit already exists for this date and time.');
    }

    await connection.execute(
      `UPDATE visit
       SET visit_type = ?, visit_date = ?, visit_time = ?
       WHERE visit_id = ?`,
      [nextType, nextDate, nextTime, visitId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISIT_UPDATED',
      ipAddress,
      userAgent,
      details: { visitId, visitType: nextType, visitDate: nextDate, visitTime: nextTime }
    });

    return await getVisitById(visitId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function approveVisit({ visitId, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query('SELECT * FROM visit WHERE visit_id = ? FOR UPDATE', [visitId]);
    if (rows.length === 0) throw AppError.notFound('Visit record not found.');
    const visit = rows[0];

    if (visit.visit_status !== 'PENDING') {
      throw AppError.badRequest(`Only PENDING visits can be approved. Current status is ${visit.visit_status}.`);
    }

    const [visitorRows] = await connection.query('SELECT status, verification_status FROM visitor WHERE visitor_id = ?', [visit.visitor_id]);
    if (!visitorRows[0] || visitorRows[0].status !== 'ACTIVE' || visitorRows[0].verification_status === 'REJECTED') {
      throw AppError.badRequest('Cannot approve visit for an inactive or rejected visitor.');
    }

    let passNumber = visit.visitor_pass_number;
    if (!passNumber) {
      const [prisonRows] = await connection.query('SELECT * FROM prison WHERE prison_id = ?', [visit.prison_id]);
      passNumber = await generateUniquePassNumber(connection, visitId, prisonRows[0] || {});
    }

    await connection.execute(
      `UPDATE visit SET visit_status = 'APPROVED', visitor_pass_number = ? WHERE visit_id = ?`,
      [passNumber, visitId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISIT_APPROVED',
      ipAddress,
      userAgent,
      details: { visitId, passNumber }
    });

    return await getVisitById(visitId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function rejectVisit({ visitId, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query('SELECT * FROM visit WHERE visit_id = ? FOR UPDATE', [visitId]);
    if (rows.length === 0) throw AppError.notFound('Visit record not found.');
    const visit = rows[0];

    if (!['PENDING', 'APPROVED'].includes(visit.visit_status) || visit.check_in_time) {
      throw AppError.badRequest(`Visits in ${visit.visit_status} status cannot be rejected.`);
    }

    await connection.execute(`UPDATE visit SET visit_status = 'REJECTED' WHERE visit_id = ?`, [visitId]);
    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISIT_REJECTED',
      ipAddress,
      userAgent,
      details: { visitId, previousStatus: visit.visit_status }
    });

    return await getVisitById(visitId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function cancelVisit({ visitId, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query('SELECT * FROM visit WHERE visit_id = ? FOR UPDATE', [visitId]);
    if (rows.length === 0) throw AppError.notFound('Visit record not found.');
    const visit = rows[0];

    if (!['PENDING', 'APPROVED'].includes(visit.visit_status) || visit.check_in_time) {
      throw AppError.badRequest(`Visits in ${visit.visit_status} status cannot be cancelled.`);
    }

    await connection.execute(`UPDATE visit SET visit_status = 'CANCELLED' WHERE visit_id = ?`, [visitId]);
    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISIT_CANCELLED',
      ipAddress,
      userAgent,
      details: { visitId, previousStatus: visit.visit_status }
    });

    return await getVisitById(visitId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function checkInVisit({ visitId, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT v.*, DATE_FORMAT(v.visit_date, '%Y-%m-%d') AS visit_date_str, CURDATE() AS today_date
       FROM visit v WHERE v.visit_id = ? FOR UPDATE`,
      [visitId]
    );
    if (rows.length === 0) throw AppError.notFound('Visit record not found.');
    const visit = rows[0];

    if (visit.visit_status === 'CHECKED_IN' || visit.check_in_time) {
      throw AppError.conflict('Visitor has already checked in for this visit.');
    }

    if (['CANCELLED', 'COMPLETED', 'REJECTED'].includes(visit.visit_status)) {
      throw AppError.badRequest(`Cannot check in: visit booking is already ${visit.visit_status}.`);
    }

    if (visit.visit_status !== 'APPROVED') {
      throw AppError.badRequest(`Visit must be APPROVED before check-in. Current status is ${visit.visit_status}.`);
    }

    if (!visit.visitor_pass_number) {
      throw AppError.badRequest('Cannot check in because no visitor pass number has been issued for this visit.');
    }

    const todayStr = toIsoDateOnly(visit.today_date);
    if (visit.visit_date_str && todayStr && visit.visit_date_str < todayStr) {
      throw AppError.badRequest(`Cannot check in: visit booking date (${visit.visit_date_str}) has already passed.`);
    }

    const [inmateRows] = await connection.query(
      'SELECT inmate_status FROM inmate WHERE inmate_id = ?',
      [visit.inmate_id]
    );
    if (!inmateRows[0] || inmateRows[0].inmate_status !== 'ACTIVE') {
      throw AppError.badRequest('Cannot check in: inmate custody status is not ACTIVE.');
    }

    const [visitorRows] = await connection.query(
      'SELECT status, verification_status FROM visitor WHERE visitor_id = ? FOR UPDATE',
      [visit.visitor_id]
    );
    if (!visitorRows[0] || visitorRows[0].status !== 'ACTIVE') {
      throw AppError.badRequest('Cannot check in an inactive visitor.');
    }

    const verStatus = String(visitorRows[0].verification_status || '').toUpperCase();
    if (verStatus !== 'VERIFIED') {
      const reasons = {
        PENDING: 'Check-in blocked: Visitor identity verification is PENDING. Inspect the original identification document and verify the visitor first.',
        REJECTED: 'Check-in blocked: Visitor identity verification was REJECTED. Entry is prohibited.',
        EXPIRED: 'Check-in blocked: Visitor identification document is marked EXPIRED. Updated identification must be inspected and re-verified.'
      };
      throw AppError.badRequest(
        reasons[verStatus] || `Check-in blocked: Visitor verification status is ${verStatus || 'UNVERIFIED'} and must be VERIFIED.`
      );
    }

    await connection.execute(
      `UPDATE visit SET check_in_time = NOW(), visit_status = 'CHECKED_IN' WHERE visit_id = ?`,
      [visitId]
    );
    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISIT_CHECKED_IN',
      ipAddress,
      userAgent,
      details: {
        visitId,
        visitorId: visit.visitor_id,
        passNumber: visit.visitor_pass_number,
        verificationStatus: verStatus
      }
    });

    return await getVisitById(visitId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function checkOutVisit({ visitId, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query('SELECT * FROM visit WHERE visit_id = ? FOR UPDATE', [visitId]);
    if (rows.length === 0) throw AppError.notFound('Visit record not found.');
    const visit = rows[0];

    if (visit.visit_status === 'COMPLETED' || visit.check_out_time) {
      throw AppError.conflict('Visitor has already checked out from this visit.');
    }

    if (visit.visit_status !== 'CHECKED_IN' || !visit.check_in_time) {
      throw AppError.badRequest('Visitor must be checked in before checking out.');
    }

    await connection.execute(
      `UPDATE visit SET check_out_time = NOW(), visit_status = 'COMPLETED' WHERE visit_id = ?`,
      [visitId]
    );
    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'VISIT_CHECKED_OUT',
      ipAddress,
      userAgent,
      details: { visitId, visitorId: visit.visitor_id, passNumber: visit.visitor_pass_number }
    });

    return await getVisitById(visitId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function getOrIssueVisitorPass({ visitId, issueIfMissing = false, staffUser, ipAddress, userAgent }) {
  const visit = await getVisitById(visitId);

  if (!visit.visitor_pass_number) {
    if (!issueIfMissing) {
      throw AppError.notFound('Visitor pass has not been generated for this visit.');
    }
    if (['CANCELLED', 'REJECTED'].includes(visit.visit_status)) {
      throw AppError.badRequest(`Cannot issue a visitor pass for a ${visit.visit_status} visit.`);
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [prisonRows] = await connection.query('SELECT * FROM prison WHERE prison_id = ?', [visit.prison_id]);
      const passNumber = await generateUniquePassNumber(connection, visitId, prisonRows[0] || {});
      await connection.execute(
        'UPDATE visit SET visitor_pass_number = ? WHERE visit_id = ?',
        [passNumber, visitId]
      );
      await connection.commit();

      await logAuditEvent({
        userId: staffUser.userId,
        actionType: 'VISITOR_PASS_ISSUED',
        ipAddress,
        userAgent,
        details: { visitId, passNumber }
      });

      return await getVisitById(visitId);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  return visit;
}

async function getInmateVisitHistory(inmateId) {
  const [exists] = await pool.query('SELECT inmate_id FROM inmate WHERE inmate_id = ?', [inmateId]);
  if (exists.length === 0) {
    throw AppError.notFound('Inmate record not found.');
  }

  const [rows] = await pool.query(
    `${VISIT_SELECT_SQL}
     WHERE v.inmate_id = ?
     ORDER BY v.visit_date DESC, v.visit_time DESC, v.visit_id DESC`,
    [inmateId]
  );
  return rows;
}

module.exports = {
  VALID_ID_TYPES,
  VALID_VISITOR_STATUSES,
  VALID_VERIFICATION_STATUSES,
  VALID_VISIT_STATUSES,
  listVisitors,
  getVisitorById,
  createVisitor,
  registerVisitorLegacyCombined,
  updateVisitor,
  updateVisitorStatus,
  updateVisitorVerification,
  getVisitorVisitHistory,
  getVisitFormLookups,
  listVisits,
  getVisitById,
  createVisit,
  updateVisit,
  approveVisit,
  rejectVisit,
  cancelVisit,
  checkInVisit,
  checkOutVisit,
  getOrIssueVisitorPass,
  getInmateVisitHistory
};
