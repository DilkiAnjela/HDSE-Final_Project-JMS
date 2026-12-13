'use strict';

const pool = require('../config/database');
const AppError = require('../utils/AppError');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');

const VALID_PROGRAM_TYPES = new Set(['VOCATIONAL', 'EDUCATIONAL', 'PSYCHOSOCIAL', 'LIFE_SKILLS', 'BEHAVIOURAL']);
const VALID_PROGRAM_STATUSES = new Set(['ACTIVE', 'COMPLETED', 'SUSPENDED', 'INACTIVE']);
const VALID_ENROLLMENT_STATUSES = new Set(['ENROLLED', 'IN_PROGRESS', 'COMPLETED', 'WITHDRAWN']);

function nullIfBlank(val) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
}

function normalizeDate(val, fieldLabel) {
  const cleaned = nullIfBlank(val);
  if (!cleaned) return null;

  const datePart = cleaned.length >= 10 && cleaned[10] === 'T' ? cleaned.slice(0, 10) : cleaned;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    throw AppError.badRequest(`${fieldLabel} must be a valid date in YYYY-MM-DD format.`);
  }
  const [y, m, d] = datePart.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() + 1 !== m ||
    dt.getUTCDate() !== d
  ) {
    throw AppError.badRequest(`${fieldLabel} is not a valid calendar date.`);
  }
  return datePart;
}

async function resolveRehabPrisonId(staffId) {
  const [staffRows] = await pool.query('SELECT prison_id FROM staff WHERE staff_id = ?', [staffId]);
  if (!staffRows.length || !staffRows[0].prison_id) {
    throw AppError.forbidden('Rehabilitation officer is not assigned to an active prison facility.');
  }
  return staffRows[0].prison_id;
}

/**
 * Retrieves the authenticated Rehabilitation Officer staff profile
 */
async function getRehabilitationOfficerProfile(staffId) {
  const [rows] = await pool.query(
    `SELECT
      s.staff_id, s.staff_number, s.full_name, s.NIC, s.gender,
      DATE_FORMAT(s.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      s.designation, s.department, s.phone, s.email,
      DATE_FORMAT(s.date_joined, '%Y-%m-%d') AS date_joined,
      s.status AS employment_status,
      p.prison_id, p.prison_code, p.prison_name, p.address AS prison_location, p.district,
      u.user_id, u.username, u.two_factor_enabled, u.last_login AS last_login_at, u.account_status
    FROM staff s
    JOIN prison p ON s.prison_id = p.prison_id
    JOIN useraccount u ON s.staff_id = u.staff_id
    WHERE s.staff_id = ?`,
    [staffId]
  );

  if (!rows.length) {
    throw AppError.notFound('Rehabilitation Officer staff record or prison assignment not found.');
  }

  return rows[0];
}

/**
 * Calculates real institutional rehabilitation statistics from rehabilitationprogram & programenrollment
 */
async function getRehabilitationStatistics(staffId) {
  const prisonId = await resolveRehabPrisonId(staffId);

  const [[progStats]] = await pool.query(
    `SELECT
      COUNT(*) AS totalProgrammes,
      SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeProgrammes,
      SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completedProgrammes,
      SUM(CASE WHEN status IN ('SUSPENDED', 'INACTIVE') THEN 1 ELSE 0 END) AS inactiveProgrammes
     FROM rehabilitationprogram
     WHERE prison_id = ?`,
    [prisonId]
  );

  const [[enrollStats]] = await pool.query(
    `SELECT
      COUNT(*) AS totalEnrollments,
      COUNT(DISTINCT inmate_id) AS totalUnderRehabilitation,
      SUM(CASE WHEN completion_status IN ('IN_PROGRESS', 'ENROLLED') THEN 1 ELSE 0 END) AS programmeParticipants,
      SUM(CASE WHEN completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completedEnrollments,
      SUM(CASE WHEN completion_status = 'WITHDRAWN' THEN 1 ELSE 0 END) AS withdrawnEnrollments,
      SUM(CASE WHEN completion_status = 'ENROLLED' THEN 1 ELSE 0 END) AS pendingEnrollments
     FROM programenrollment
     WHERE prison_id = ?`,
    [prisonId]
  );

  const [[inmateStats]] = await pool.query(
    `SELECT COUNT(*) AS totalFacilityInmates
     FROM inmate
     WHERE prison_id = ? AND inmate_status = 'ACTIVE'`,
    [prisonId]
  );

  return {
    totalProgrammes: Number(progStats?.totalProgrammes) || 0,
    activeProgrammes: Number(progStats?.activeProgrammes) || 0,
    completedProgrammes: Number(progStats?.completedProgrammes) || 0,
    inactiveProgrammes: Number(progStats?.inactiveProgrammes) || 0,
    totalEnrollments: Number(enrollStats?.totalEnrollments) || 0,
    totalUnderRehabilitation: Number(enrollStats?.totalUnderRehabilitation) || 0,
    programmeParticipants: Number(enrollStats?.programmeParticipants) || 0,
    completedEnrollments: Number(enrollStats?.completedEnrollments) || 0,
    withdrawnEnrollments: Number(enrollStats?.withdrawnEnrollments) || 0,
    pendingEnrollments: Number(enrollStats?.pendingEnrollments) || 0,
    totalFacilityInmates: Number(inmateStats?.totalFacilityInmates) || 0,
    // Legacy compatibility keys for removed sub-modules
    counsellingToday: 0,
    pendingAssessments: 0,
    trainingSessionsScheduled: 0,
    requiringFollowUp: 0,
    reintegrationPlansInProgress: 0
  };
}

/**
 * Returns comprehensive overview for the Rehabilitation Officer Dashboard from MySQL
 */
async function getRehabilitationOverview(staffId) {
  const profile = await getRehabilitationOfficerProfile(staffId);
  const statistics = await getRehabilitationStatistics(staffId);
  const prisonId = profile.prison_id;

  const [activeProgrammesList] = await pool.query(
    `SELECT
      rp.program_id, rp.program_code, rp.program_name, rp.program_type,
      rp.description, rp.duration, rp.capacity, rp.location,
      DATE_FORMAT(rp.start_date, '%Y-%m-%d') AS start_date,
      DATE_FORMAT(rp.end_date, '%Y-%m-%d') AS end_date,
      rp.status,
      SUM(CASE WHEN pe.completion_status IN ('IN_PROGRESS', 'ENROLLED') THEN 1 ELSE 0 END) AS enrolled_count,
      SUM(CASE WHEN pe.completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count
    FROM rehabilitationprogram rp
    LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
    WHERE rp.prison_id = ? AND rp.status = 'ACTIVE'
    GROUP BY rp.program_id
    ORDER BY rp.program_id ASC`,
    [prisonId]
  );

  const [recentEnrollments] = await pool.query(
    `SELECT
      pe.enrollment_id, pe.enrollment_code, pe.program_id, pe.inmate_id,
      DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
      DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
      pe.completion_status, pe.overall_progress, pe.attendance, pe.performance,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(COALESCE(i.first_name, ''), ' ', COALESCE(i.last_name, ''))) AS inmate_name,
      rp.program_name, rp.program_code, rp.program_type
    FROM programenrollment pe
    JOIN inmate i ON pe.inmate_id = i.inmate_id
    JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
    WHERE pe.prison_id = ?
    ORDER BY pe.enrollment_date DESC, pe.updated_at DESC
    LIMIT 6`,
    [prisonId]
  );

  const [participationBreakdown] = await pool.query(
    `SELECT
      rp.program_id, rp.program_code, rp.program_name, rp.program_type, rp.capacity, rp.status,
      COUNT(pe.enrollment_id) AS total_enrollments,
      SUM(CASE WHEN pe.completion_status IN ('IN_PROGRESS', 'ENROLLED') THEN 1 ELSE 0 END) AS active_count,
      SUM(CASE WHEN pe.completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count,
      SUM(CASE WHEN pe.completion_status = 'WITHDRAWN' THEN 1 ELSE 0 END) AS withdrawn_count
    FROM rehabilitationprogram rp
    LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
    WHERE rp.prison_id = ?
    GROUP BY rp.program_id
    ORDER BY active_count DESC, rp.program_id ASC`,
    [prisonId]
  );

  const [recentActivities] = await pool.query(
    `SELECT
      'ENROLLMENT' AS activity_type,
      pe.enrollment_id AS reference_id,
      CONCAT(COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)), ' (', i.inmate_number, ') — ', rp.program_name) AS title,
      pe.completion_status AS status,
      DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS activity_date,
      pe.updated_at
    FROM programenrollment pe
    JOIN inmate i ON pe.inmate_id = i.inmate_id
    JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
    WHERE pe.prison_id = ?
    ORDER BY pe.updated_at DESC
    LIMIT 6`,
    [prisonId]
  );

  return {
    profile,
    statistics,
    activeProgrammesList,
    recentEnrollments,
    participationBreakdown,
    recentActivities,
    // Legacy compatibility keys
    todayCounselling: [],
    urgentFollowUps: [],
    systemDate: new Date().toISOString().split('T')[0]
  };
}

/**
 * Lists active inmates in the Rehabilitation Officer's assigned prison for searchable selectors
 */
async function getInmatesList(prisonId, search = '', limit = 250) {
  const safeLimit = Math.min(Math.max(Number(limit) || 250, 1), 500);
  let query = `
    SELECT
      i.inmate_id,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(COALESCE(i.first_name, ''), ' ', COALESCE(i.last_name, ''))) AS full_name,
      i.NIC,
      DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      i.gender,
      i.photo,
      DATE_FORMAT(i.admission_date, '%Y-%m-%d') AS admission_date,
      i.inmate_status,
      i.prison_id,
      p.prison_name,
      c.cell_number,
      c.block AS block_name,
      (SELECT COUNT(*) FROM programenrollment pe
       WHERE pe.inmate_id = i.inmate_id AND pe.completion_status IN ('IN_PROGRESS', 'ENROLLED')) AS active_enrollment_count
    FROM inmate i
    JOIN prison p ON i.prison_id = p.prison_id
    LEFT JOIN cell c ON i.cell_id = c.cell_id
    WHERE i.prison_id = ? AND (i.inmate_status = 'ACTIVE' OR i.inmate_status IS NULL)
  `;
  const params = [prisonId];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    query += ` AND (i.inmate_number LIKE ? OR i.full_name LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR i.NIC LIKE ?)`;
    params.push(term, term, term, term, term);
  }

  query += ' ORDER BY i.inmate_number ASC LIMIT ?';
  params.push(safeLimit);

  const [rows] = await pool.query(query, params);
  return rows;
}

/**
 * Lists rehabilitation programmes with search, category, status & pagination
 */
async function listProgrammes({ prisonId, search = '', category = '', status = '', page = 1, limit = 12 }) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 100);

  const whereClauses = ['rp.prison_id = ?'];
  const params = [prisonId];

  if (category && String(category).trim()) {
    whereClauses.push('rp.program_type = ?');
    params.push(String(category).trim().toUpperCase());
  }

  if (status && String(status).trim()) {
    whereClauses.push('rp.status = ?');
    params.push(String(status).trim().toUpperCase());
  }

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    whereClauses.push('(rp.program_id LIKE ? OR rp.program_code LIKE ? OR rp.program_name LIKE ? OR rp.location LIKE ?)');
    params.push(term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM rehabilitationprogram rp ${whereSql}`,
    params
  );
  const total = Number(cntRows[0]?.total || 0);

  const offset = (safePage - 1) * safeLimit;
  const [rows] = await pool.query(
    `SELECT
      rp.program_id, rp.program_code, rp.prison_id, rp.assigned_officer_id,
      rp.program_name, rp.program_type, rp.description, rp.objectives,
      DATE_FORMAT(rp.start_date, '%Y-%m-%d') AS start_date,
      DATE_FORMAT(rp.end_date, '%Y-%m-%d') AS end_date,
      rp.duration, rp.location, rp.capacity, rp.status,
      rp.created_at, rp.updated_at,
      p.prison_name,
      s.full_name AS instructor_name, s.designation AS instructor_designation,
      (SELECT COUNT(*) FROM programenrollment pe
       WHERE pe.program_id = rp.program_id AND pe.completion_status IN ('IN_PROGRESS', 'ENROLLED')) AS participant_count,
      (SELECT COUNT(*) FROM programenrollment pe WHERE pe.program_id = rp.program_id) AS total_enrolled
    FROM rehabilitationprogram rp
    JOIN prison p ON rp.prison_id = p.prison_id
    LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
    ${whereSql}
    ORDER BY rp.program_id ASC
    LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    programmes: rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1)
    }
  };
}

/**
 * Gets a single rehabilitation programme by ID
 */
async function getProgrammeById(programId, prisonId) {
  const [rows] = await pool.query(
    `SELECT
      rp.program_id, rp.program_code, rp.prison_id, rp.assigned_officer_id,
      rp.program_name, rp.program_type, rp.description, rp.objectives,
      DATE_FORMAT(rp.start_date, '%Y-%m-%d') AS start_date,
      DATE_FORMAT(rp.end_date, '%Y-%m-%d') AS end_date,
      rp.duration, rp.location, rp.capacity, rp.status,
      rp.created_at, rp.updated_at,
      p.prison_name,
      s.full_name AS instructor_name, s.designation AS instructor_designation,
      (SELECT COUNT(*) FROM programenrollment pe
       WHERE pe.program_id = rp.program_id AND pe.completion_status IN ('IN_PROGRESS', 'ENROLLED')) AS participant_count,
      (SELECT COUNT(*) FROM programenrollment pe WHERE pe.program_id = rp.program_id) AS total_enrolled
    FROM rehabilitationprogram rp
    JOIN prison p ON rp.prison_id = p.prison_id
    LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
    WHERE rp.program_id = ? AND rp.prison_id = ?`,
    [programId, prisonId]
  );

  if (!rows.length) {
    throw AppError.notFound('Rehabilitation programme not found or access restricted.');
  }

  return rows[0];
}

/**
 * Creates a rehabilitation programme
 */
async function createProgramme(data, staffId, prisonId, auditMeta = {}) {
  const programName = nullIfBlank(data.program_name);
  if (!programName) {
    throw AppError.badRequest('Programme name is required.');
  }

  const programType = nullIfBlank(data.program_type)?.toUpperCase() || 'VOCATIONAL';
  if (!VALID_PROGRAM_TYPES.has(programType)) {
    throw AppError.badRequest('Invalid programme category/type.');
  }

  const status = nullIfBlank(data.status)?.toUpperCase() || 'ACTIVE';
  if (!VALID_PROGRAM_STATUSES.has(status)) {
    throw AppError.badRequest('Invalid programme status.');
  }

  const startDate = data.start_date !== undefined
    ? normalizeDate(data.start_date, 'Start Date')
    : new Date().toISOString().split('T')[0];
  const endDate = data.end_date !== undefined
    ? normalizeDate(data.end_date, 'End Date')
    : null;

  if (startDate && endDate && endDate < startDate) {
    throw AppError.badRequest('Programme End Date cannot be earlier than Start Date.');
  }

  const capacity = data.capacity !== undefined && data.capacity !== '' ? Number(data.capacity) : 20;
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw AppError.badRequest('Programme capacity must be a positive whole number of at least 1.');
  }

  const programId = await generateNextCode('REHAB_PROGRAMME');
  const seqNum = programId.replace(/^RBG/, '');
  const code = nullIfBlank(data.program_code) || `PRG-${new Date().getFullYear()}-${seqNum}`;

  await pool.execute(
    `INSERT INTO rehabilitationprogram (
      program_id, program_code, prison_id, assigned_officer_id, program_name,
      program_type, description, objectives, start_date, end_date,
      duration, location, capacity, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      programId,
      code,
      prisonId,
      staffId,
      programName,
      programType,
      nullIfBlank(data.description),
      nullIfBlank(data.objectives),
      startDate,
      endDate,
      nullIfBlank(data.duration) || '6 Months',
      nullIfBlank(data.location) || 'Rehabilitation Centre',
      capacity,
      status
    ]
  );

  await logAuditEvent({
    userId: auditMeta.userId || null,
    actionType: 'CREATE_REHAB_PROGRAMME',
    ipAddress: auditMeta.ipAddress || null,
    userAgent: auditMeta.userAgent || null,
    details: { programId, programCode: code, programName, prisonId, staffId }
  });

  return getProgrammeById(programId, prisonId);
}

/**
 * Updates a rehabilitation programme safely without COALESCING blank dates
 */
async function updateProgramme(programId, data, staffId, prisonId, auditMeta = {}) {
  const existing = await getProgrammeById(programId, prisonId);

  const updates = [];
  const params = [];

  if (Object.prototype.hasOwnProperty.call(data, 'program_name')) {
    const val = nullIfBlank(data.program_name);
    if (!val) throw AppError.badRequest('Programme name cannot be empty.');
    updates.push('program_name = ?');
    params.push(val);
  }

  if (Object.prototype.hasOwnProperty.call(data, 'program_type')) {
    const val = nullIfBlank(data.program_type)?.toUpperCase();
    if (!val || !VALID_PROGRAM_TYPES.has(val)) {
      throw AppError.badRequest('Invalid programme category/type.');
    }
    updates.push('program_type = ?');
    params.push(val);
  }

  if (Object.prototype.hasOwnProperty.call(data, 'status')) {
    const nextStatus = nullIfBlank(data.status)?.toUpperCase();
    if (!nextStatus || !VALID_PROGRAM_STATUSES.has(nextStatus)) {
      throw AppError.badRequest('Invalid programme status.');
    }
    if (nextStatus !== 'ACTIVE' && Number(existing.participant_count) > 0 && nextStatus === 'INACTIVE') {
      throw AppError.conflict(
        `Cannot deactivate programme while ${existing.participant_count} active participant(s) remain enrolled.`
      );
    }
    updates.push('status = ?');
    params.push(nextStatus);
  }

  const nextStart = Object.prototype.hasOwnProperty.call(data, 'start_date')
    ? normalizeDate(data.start_date, 'Start Date')
    : existing.start_date;
  const nextEnd = Object.prototype.hasOwnProperty.call(data, 'end_date')
    ? normalizeDate(data.end_date, 'End Date')
    : existing.end_date;

  if (nextStart && nextEnd && nextEnd < nextStart) {
    throw AppError.badRequest('Programme End Date cannot be earlier than Start Date.');
  }

  if (Object.prototype.hasOwnProperty.call(data, 'start_date')) {
    updates.push('start_date = ?');
    params.push(nextStart);
  }
  if (Object.prototype.hasOwnProperty.call(data, 'end_date')) {
    updates.push('end_date = ?');
    params.push(nextEnd);
  }

  for (const col of ['description', 'objectives', 'duration', 'location']) {
    if (Object.prototype.hasOwnProperty.call(data, col)) {
      updates.push(`${col} = ?`);
      params.push(nullIfBlank(data[col]));
    }
  }

  if (Object.prototype.hasOwnProperty.call(data, 'capacity')) {
    const cap = Number(data.capacity);
    if (!Number.isInteger(cap) || cap < 1) {
      throw AppError.badRequest('Programme capacity must be at least 1.');
    }
    if (cap < Number(existing.participant_count || 0)) {
      throw AppError.conflict(
        `Capacity (${cap}) cannot be less than current active participants (${existing.participant_count}).`
      );
    }
    updates.push('capacity = ?');
    params.push(cap);
  }

  if (updates.length === 0) {
    throw AppError.badRequest('No valid fields supplied to update.');
  }

  params.push(programId, prisonId);

  await pool.execute(
    `UPDATE rehabilitationprogram SET ${updates.join(', ')} WHERE program_id = ? AND prison_id = ?`,
    params
  );

  await logAuditEvent({
    userId: auditMeta.userId || null,
    actionType: 'UPDATE_REHAB_PROGRAMME',
    ipAddress: auditMeta.ipAddress || null,
    userAgent: auditMeta.userAgent || null,
    details: { programId, prisonId, staffId, updatedFields: Object.keys(data) }
  });

  return getProgrammeById(programId, prisonId);
}

/**
 * Status transition helper for rehabilitation programmes
 */
async function updateProgrammeStatus(programId, status, staffId, prisonId, auditMeta = {}) {
  return updateProgramme(programId, { status }, staffId, prisonId, auditMeta);
}

/**
 * Lists programme enrollments with search, programme, status, and date filters
 */
async function listEnrollments({
  prisonId,
  search = '',
  programId = '',
  status = '',
  startDate = '',
  endDate = '',
  page = 1,
  limit = 15
}) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 100);

  const whereClauses = ['pe.prison_id = ?'];
  const params = [prisonId];

  if (programId && String(programId).trim()) {
    whereClauses.push('pe.program_id = ?');
    params.push(String(programId).trim());
  }

  if (status && String(status).trim()) {
    whereClauses.push('pe.completion_status = ?');
    params.push(String(status).trim().toUpperCase());
  }

  if (startDate && String(startDate).trim()) {
    whereClauses.push('pe.enrollment_date >= ?');
    params.push(normalizeDate(startDate, 'Start Date'));
  }

  if (endDate && String(endDate).trim()) {
    whereClauses.push('pe.enrollment_date <= ?');
    params.push(normalizeDate(endDate, 'End Date'));
  }

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    whereClauses.push(
      '(pe.enrollment_id LIKE ? OR pe.enrollment_code LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR rp.program_name LIKE ?)'
    );
    params.push(term, term, term, term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM programenrollment pe
     JOIN inmate i ON pe.inmate_id = i.inmate_id
     LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
     ${whereSql}`,
    params
  );
  const total = Number(cntRows[0]?.total || 0);

  const offset = (safePage - 1) * safeLimit;
  const [rows] = await pool.query(
    `SELECT
      pe.enrollment_id, pe.enrollment_code, pe.program_id, pe.inmate_id, pe.prison_id,
      DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
      DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
      pe.attendance, pe.completion_status, pe.overall_progress, pe.performance,
      pe.skills_acquired, pe.rehabilitation_progress, pe.officer_remarks, pe.updated_at,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
      p.prison_name,
      rp.program_name, rp.program_code, rp.program_type, rp.duration, rp.location
    FROM programenrollment pe
    JOIN inmate i ON pe.inmate_id = i.inmate_id
    JOIN prison p ON pe.prison_id = p.prison_id
    LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
    ${whereSql}
    ORDER BY pe.enrollment_date DESC, pe.updated_at DESC
    LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    enrollments: rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1)
    }
  };
}

async function getEnrollmentById(enrollmentId, prisonId) {
  const [rows] = await pool.query(
    `SELECT
      pe.enrollment_id, pe.enrollment_code, pe.program_id, pe.inmate_id, pe.prison_id,
      DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
      DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
      pe.attendance, pe.completion_status, pe.overall_progress, pe.performance,
      pe.skills_acquired, pe.rehabilitation_progress, pe.officer_remarks, pe.updated_at,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
      i.inmate_status,
      p.prison_name,
      c.cell_number,
      rp.program_name, rp.program_code, rp.program_type, rp.duration, rp.location, rp.status AS program_status
    FROM programenrollment pe
    JOIN inmate i ON pe.inmate_id = i.inmate_id
    JOIN prison p ON pe.prison_id = p.prison_id
    LEFT JOIN cell c ON i.cell_id = c.cell_id
    LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
    WHERE pe.enrollment_id = ? AND pe.prison_id = ?`,
    [enrollmentId, prisonId]
  );

  if (!rows.length) {
    throw AppError.notFound('Programme enrollment not found or access restricted.');
  }

  return rows[0];
}

/**
 * Enrolls a prisoner into a rehabilitation programme inside a transaction with full validations
 */
async function enrollPrisoner(data, staffId, prisonId, auditMeta = {}) {
  const programId = nullIfBlank(data.program_id);
  const inmateId = nullIfBlank(data.inmate_id);
  if (!programId || !inmateId) {
    throw AppError.badRequest('Please select both an inmate and a rehabilitation programme.');
  }

  const enrollmentDate = data.enrollment_date !== undefined
    ? normalizeDate(data.enrollment_date, 'Enrolment Date')
    : new Date().toISOString().split('T')[0];

  const completionStatus = nullIfBlank(data.completion_status)?.toUpperCase() || 'IN_PROGRESS';
  if (!VALID_ENROLLMENT_STATUSES.has(completionStatus)) {
    throw AppError.badRequest('Invalid enrolment status. Allowed: ENROLLED, IN_PROGRESS, COMPLETED, WITHDRAWN.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Validate inmate belongs to officer's authorized prison and is ACTIVE
    const [inmateRows] = await connection.query(
      'SELECT inmate_id, prison_id, inmate_status FROM inmate WHERE inmate_id = ?',
      [inmateId]
    );
    if (!inmateRows.length) {
      throw AppError.notFound('Selected inmate record was not found.');
    }
    if (inmateRows[0].prison_id !== prisonId) {
      throw AppError.forbidden('Access denied. Selected inmate belongs to another prison facility.');
    }
    if (inmateRows[0].inmate_status !== 'ACTIVE') {
      throw AppError.badRequest(`Cannot enroll inmate with status "${inmateRows[0].inmate_status}".`);
    }

    // 2. Lock programme row and validate existence, status & capacity
    const [progRows] = await connection.query(
      'SELECT program_id, prison_id, program_name, capacity, status FROM rehabilitationprogram WHERE program_id = ? FOR UPDATE',
      [programId]
    );
    if (!progRows.length) {
      throw AppError.notFound('Selected rehabilitation programme was not found.');
    }
    if (progRows[0].prison_id !== prisonId) {
      throw AppError.forbidden('Access denied. Selected programme belongs to another prison facility.');
    }
    if (progRows[0].status !== 'ACTIVE') {
      throw AppError.badRequest(`Cannot enroll into programme with status "${progRows[0].status}".`);
    }

    // 3. Check duplicate active enrollment in the same programme
    const [dupRows] = await connection.query(
      `SELECT enrollment_id FROM programenrollment
       WHERE program_id = ? AND inmate_id = ? AND completion_status IN ('IN_PROGRESS', 'ENROLLED')`,
      [programId, inmateId]
    );
    if (dupRows.length > 0) {
      throw AppError.conflict('Inmate is already actively enrolled in this rehabilitation programme.');
    }

    // 4. Enforce programme capacity
    const [[capRow]] = await connection.query(
      `SELECT COUNT(*) AS activeCount FROM programenrollment
       WHERE program_id = ? AND completion_status IN ('IN_PROGRESS', 'ENROLLED')`,
      [programId]
    );
    if (progRows[0].capacity && Number(capRow?.activeCount || 0) >= Number(progRows[0].capacity)) {
      throw AppError.conflict(
        `Programme "${progRows[0].program_name}" has reached maximum capacity (${progRows[0].capacity}).`
      );
    }

    const enrollmentId = await generateNextCode('PROGRAMME_ENROLLMENT', connection);
    const completionDate = completionStatus === 'COMPLETED'
      ? (normalizeDate(data.completion_date, 'Completion Date') || enrollmentDate)
      : normalizeDate(data.completion_date, 'Completion Date');

    await connection.execute(
      `INSERT INTO programenrollment (
        enrollment_id, enrollment_code, program_id, inmate_id, prison_id, enrolled_by,
        enrollment_date, completion_date, attendance, completion_status,
        overall_progress, performance, skills_acquired, rehabilitation_progress, officer_remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        enrollmentId,
        enrollmentId,
        programId,
        inmateId,
        prisonId,
        null,
        enrollmentDate,
        completionDate,
        nullIfBlank(data.attendance) || null,
        completionStatus,
        nullIfBlank(data.overall_progress) || 'Satisfactory',
        nullIfBlank(data.performance) || 'Active',
        nullIfBlank(data.skills_acquired),
        nullIfBlank(data.rehabilitation_progress) || 'Commenced programme syllabus.',
        nullIfBlank(data.officer_remarks)
      ]
    );

    await connection.commit();

    await logAuditEvent({
      userId: auditMeta.userId || null,
      actionType: 'ENROLL_PRISONER_REHAB',
      ipAddress: auditMeta.ipAddress || null,
      userAgent: auditMeta.userAgent || null,
      details: { enrollmentId, programId, inmateId, prisonId, staffId }
    });

    return getEnrollmentById(enrollmentId, prisonId);
  } catch (err) {
    await connection.rollback().catch(() => {});
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Updates an enrollment record & progress details safely (without allowing PK/FK reassignment)
 */
async function updateEnrollment(enrollmentId, data, staffId, prisonId, auditMeta = {}) {
  const existing = await getEnrollmentById(enrollmentId, prisonId);

  const updates = [];
  const params = [];

  if (Object.prototype.hasOwnProperty.call(data, 'completion_status')) {
    const nextStatus = nullIfBlank(data.completion_status)?.toUpperCase();
    if (!nextStatus || !VALID_ENROLLMENT_STATUSES.has(nextStatus)) {
      throw AppError.badRequest('Invalid enrolment status. Allowed: ENROLLED, IN_PROGRESS, COMPLETED, WITHDRAWN.');
    }
    updates.push('completion_status = ?');
    params.push(nextStatus);

    if (nextStatus === 'COMPLETED' && !Object.prototype.hasOwnProperty.call(data, 'completion_date') && !existing.completion_date) {
      updates.push('completion_date = CURDATE()');
    } else if (['IN_PROGRESS', 'ENROLLED'].includes(nextStatus) && !Object.prototype.hasOwnProperty.call(data, 'completion_date')) {
      updates.push('completion_date = NULL');
    }
  }

  if (Object.prototype.hasOwnProperty.call(data, 'completion_date')) {
    const compDate = normalizeDate(data.completion_date, 'Completion Date');
    if (compDate && existing.enrollment_date && compDate < existing.enrollment_date) {
      throw AppError.badRequest('Completion Date cannot be earlier than Enrolment Date.');
    }
    updates.push('completion_date = ?');
    params.push(compDate);
  }

  for (const col of ['attendance', 'overall_progress', 'performance', 'skills_acquired', 'rehabilitation_progress', 'officer_remarks']) {
    if (Object.prototype.hasOwnProperty.call(data, col)) {
      updates.push(`${col} = ?`);
      params.push(nullIfBlank(data[col]));
    }
  }

  if (updates.length === 0) {
    throw AppError.badRequest('No valid fields supplied to update enrollment.');
  }

  params.push(enrollmentId, prisonId);

  await pool.execute(
    `UPDATE programenrollment SET ${updates.join(', ')} WHERE enrollment_id = ? AND prison_id = ?`,
    params
  );

  await logAuditEvent({
    userId: auditMeta.userId || null,
    actionType: 'UPDATE_ENROLLMENT',
    ipAddress: auditMeta.ipAddress || null,
    userAgent: auditMeta.userAgent || null,
    details: { enrollmentId, prisonId, staffId, updatedFields: Object.keys(data) }
  });

  return getEnrollmentById(enrollmentId, prisonId);
}

/**
 * Aggregates verifiable rehabilitation progress from `programenrollment` & `rehabilitationprogram`
 */
async function getProgressOverview(inmateId, prisonId) {
  const [inmateRows] = await pool.query(
    `SELECT
      i.inmate_id, i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(COALESCE(i.first_name, ''), ' ', COALESCE(i.last_name, ''))) AS inmate_name,
      i.inmate_status,
      p.prison_name,
      c.cell_number
     FROM inmate i
     JOIN prison p ON i.prison_id = p.prison_id
     LEFT JOIN cell c ON i.cell_id = c.cell_id
     WHERE i.inmate_id = ? AND i.prison_id = ?`,
    [inmateId, prisonId]
  );

  if (!inmateRows.length) {
    throw AppError.notFound('Inmate record not found or access restricted.');
  }

  const [enrollments] = await pool.query(
    `SELECT
      pe.enrollment_id, pe.enrollment_code, pe.program_id, pe.inmate_id,
      DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
      DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
      pe.attendance, pe.completion_status, pe.overall_progress, pe.performance,
      pe.skills_acquired, pe.rehabilitation_progress, pe.officer_remarks, pe.updated_at,
      rp.program_name, rp.program_code, rp.program_type, rp.duration, rp.status AS program_status
     FROM programenrollment pe
     JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
     WHERE pe.inmate_id = ? AND pe.prison_id = ?
     ORDER BY pe.enrollment_date DESC, pe.updated_at DESC`,
    [inmateId, prisonId]
  );

  const activeCount = enrollments.filter((e) => ['IN_PROGRESS', 'ENROLLED'].includes(e.completion_status)).length;
  const completedCount = enrollments.filter((e) => e.completion_status === 'COMPLETED').length;
  const withdrawnCount = enrollments.filter((e) => e.completion_status === 'WITHDRAWN').length;

  return {
    inmate: inmateRows[0],
    enrollments,
    summary: {
      totalEnrollments: enrollments.length,
      activeEnrollments: activeCount,
      completedEnrollments: completedCount,
      withdrawnEnrollments: withdrawnCount
    },
    assessments: [],
    counselling: [],
    reintegrationPlans: []
  };
}

/**
 * Generates real rehabilitation reports directly from `rehabilitationprogram` & `programenrollment`
 */
async function getRehabilitationReports({
  prisonId,
  reportType = 'PROGRAMMES',
  programId = '',
  status = '',
  startDate,
  endDate
}) {
  const start = startDate ? normalizeDate(startDate, 'Start Date') : '2026-01-01';
  const end = endDate ? normalizeDate(endDate, 'End Date') : new Date().toISOString().split('T')[0];
  const normalizedType = String(reportType || 'PROGRAMMES').toUpperCase();

  let data = [];
  let summary = {};

  if (normalizedType === 'PROGRAMMES') {
    const progWhere = ['rp.prison_id = ?', 'rp.start_date BETWEEN ? AND ?'];
    const progParams = [prisonId, start, end];
    if (status && String(status).trim()) {
      progWhere.push('rp.status = ?');
      progParams.push(String(status).trim().toUpperCase());
    }
    const [rows] = await pool.query(
      `SELECT
        rp.program_id, rp.program_code, rp.program_name, rp.program_type,
        rp.duration, rp.location, rp.capacity, rp.status,
        DATE_FORMAT(rp.start_date, '%Y-%m-%d') AS start_date,
        DATE_FORMAT(rp.end_date, '%Y-%m-%d') AS end_date,
        COUNT(pe.enrollment_id) AS total_enrolled,
        SUM(CASE WHEN pe.completion_status IN ('IN_PROGRESS', 'ENROLLED') THEN 1 ELSE 0 END) AS active_enrolled,
        SUM(CASE WHEN pe.completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_enrolled
       FROM rehabilitationprogram rp
       LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
       WHERE ${progWhere.join(' AND ')}
       GROUP BY rp.program_id
       ORDER BY rp.start_date DESC`,
      progParams
    );
    data = rows;
    summary = {
      totalProgrammes: rows.length,
      activeProgrammes: rows.filter((r) => r.status === 'ACTIVE').length,
      completedProgrammes: rows.filter((r) => r.status === 'COMPLETED').length,
      totalEnrollments: rows.reduce((acc, r) => acc + Number(r.total_enrolled || 0), 0)
    };
  } else if (['ENROLMENTS', 'COMPLETIONS', 'ACTIVE_ENROLMENTS'].includes(normalizedType)) {
    const enrWhere = ['pe.prison_id = ?', 'pe.enrollment_date BETWEEN ? AND ?'];
    const enrParams = [prisonId, start, end];

    if (programId && String(programId).trim()) {
      enrWhere.push('pe.program_id = ?');
      enrParams.push(String(programId).trim());
    }

    if (normalizedType === 'COMPLETIONS') {
      enrWhere.push("pe.completion_status = 'COMPLETED'");
    } else if (normalizedType === 'ACTIVE_ENROLMENTS') {
      enrWhere.push("pe.completion_status IN ('IN_PROGRESS', 'ENROLLED')");
    } else if (status && String(status).trim()) {
      enrWhere.push('pe.completion_status = ?');
      enrParams.push(String(status).trim().toUpperCase());
    }

    const [rows] = await pool.query(
      `SELECT
        pe.enrollment_id, pe.enrollment_code,
        DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
        DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
        pe.completion_status, pe.overall_progress, pe.attendance, pe.skills_acquired,
        i.inmate_number,
        COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
        rp.program_id, rp.program_name, rp.program_type
       FROM programenrollment pe
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       WHERE ${enrWhere.join(' AND ')}
       ORDER BY pe.enrollment_date DESC`,
      enrParams
    );
    data = rows;
    summary = {
      totalRecords: rows.length,
      inProgress: rows.filter((r) => ['IN_PROGRESS', 'ENROLLED'].includes(r.completion_status)).length,
      completed: rows.filter((r) => r.completion_status === 'COMPLETED').length,
      withdrawn: rows.filter((r) => r.completion_status === 'WITHDRAWN').length
    };
  } else {
    // WORKLOAD / Overview summary using retained tables
    const [[progs]] = await pool.query(
      'SELECT COUNT(*) AS total, SUM(CASE WHEN status = "ACTIVE" THEN 1 ELSE 0 END) AS active FROM rehabilitationprogram WHERE prison_id = ?',
      [prisonId]
    );
    const [[enrolled]] = await pool.query(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN completion_status IN ('IN_PROGRESS', 'ENROLLED') THEN 1 ELSE 0 END) AS inProgress,
        SUM(CASE WHEN completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN completion_status = 'WITHDRAWN' THEN 1 ELSE 0 END) AS withdrawn
       FROM programenrollment
       WHERE prison_id = ? AND enrollment_date BETWEEN ? AND ?`,
      [prisonId, start, end]
    );
    const [rows] = await pool.query(
      `SELECT
        rp.program_id, rp.program_name, rp.program_type, rp.status,
        COUNT(pe.enrollment_id) AS total_enrolled
       FROM rehabilitationprogram rp
       LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id AND pe.enrollment_date BETWEEN ? AND ?
       WHERE rp.prison_id = ?
       GROUP BY rp.program_id
       ORDER BY total_enrolled DESC`,
      [start, end, prisonId]
    );
    data = rows;
    summary = {
      totalProgrammes: Number(progs?.total || 0),
      activeProgrammes: Number(progs?.active || 0),
      totalEnrollments: Number(enrolled?.total || 0),
      inProgressEnrollments: Number(enrolled?.inProgress || 0),
      completedEnrollments: Number(enrolled?.completed || 0),
      withdrawnEnrollments: Number(enrolled?.withdrawn || 0)
    };
  }

  return {
    reportType: normalizedType,
    dateRange: { startDate: start, endDate: end },
    summary,
    data
  };
}

// Legacy stub exports retained for removed routes/tests compatibility
async function listProfiles({ page = 1, limit = 15 } = {}) {
  return { profiles: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function getProfileById() { return {}; }
async function createProfile() { return { success: true, message: 'Rehabilitation profile module has been removed.' }; }
async function updateProfile() { return { success: true, message: 'Rehabilitation profile module has been removed.' }; }
async function listCounsellingSessions({ page = 1, limit = 15 } = {}) {
  return { sessions: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function scheduleCounsellingSession() { return { success: true, message: 'Counselling session module has been removed.' }; }
async function updateCounsellingSession() { return { success: true, message: 'Counselling session module has been removed.' }; }
async function listAssessments({ page = 1, limit = 15 } = {}) {
  return { assessments: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function createAssessment() { return { success: true, message: 'Behavioural assessment module has been removed.' }; }
async function updateAssessment() { return { success: true, message: 'Behavioural assessment module has been removed.' }; }
async function recordAttendance() { return { success: true, message: 'Programme attendance module has been removed.' }; }
async function listAttendance({ page = 1, limit = 15 } = {}) {
  return { attendance: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function listReintegrationPlans({ page = 1, limit = 15 } = {}) {
  return { plans: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function createReintegrationPlan() { return { success: true, message: 'Reintegration plan module has been removed.' }; }
async function updateReintegrationPlan() { return { success: true, message: 'Reintegration plan module has been removed.' }; }
async function getNotifications() { return { notifications: [], unreadCount: 0 }; }
async function markNotificationRead() { return { success: true }; }
async function markAllNotificationsRead() { return { success: true }; }

module.exports = {
  getRehabilitationOfficerProfile,
  getRehabilitationStatistics,
  getRehabilitationOverview,
  getInmatesList,
  listProfiles,
  getProfileById,
  createProfile,
  updateProfile,
  listProgrammes,
  getProgrammeById,
  createProgramme,
  updateProgramme,
  updateProgrammeStatus,
  listEnrollments,
  getEnrollmentById,
  enrollPrisoner,
  updateEnrollment,
  listCounsellingSessions,
  scheduleCounsellingSession,
  updateCounsellingSession,
  listAssessments,
  createAssessment,
  updateAssessment,
  recordAttendance,
  listAttendance,
  getProgressOverview,
  listReintegrationPlans,
  createReintegrationPlan,
  updateReintegrationPlan,
  getRehabilitationReports,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
