'use strict';

const pool = require('../config/database');
const AppError = require('../utils/AppError');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');

const VALID_BLOOD_GROUPS = new Set(['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']);
const VALID_RECORD_STATUSES = new Set(['ACTIVE', 'MONITORED', 'ARCHIVED']);

const ATTENTION_CONDITION_SQL = `(
  (m.next_checkup_date IS NOT NULL AND m.next_checkup_date <= CURDATE())
  OR (m.allergies IS NOT NULL AND TRIM(m.allergies) <> '')
  OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%acute%'
  OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%severe%'
  OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%hypertension%'
  OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%asthma%'
  OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%diabetes%'
  OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%cardiac%'
  OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%epilepsy%'
)`;

function nullIfBlank(val) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
}

function normalizeDate(val, fieldLabel) {
  const cleaned = nullIfBlank(val);
  if (!cleaned) return null;

  // Accept YYYY-MM-DD (or ISO prefix) and validate calendar validity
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

function validateClinicalFields(data, { isCreate = false } = {}) {
  if (data.blood_group !== undefined) {
    const bg = nullIfBlank(data.blood_group);
    if (bg && !VALID_BLOOD_GROUPS.has(bg.toUpperCase())) {
      throw AppError.badRequest('Invalid blood group. Allowed values: O+, O-, A+, A-, B+, B-, AB+, AB-.');
    }
  }

  if (data.status !== undefined) {
    const st = nullIfBlank(data.status);
    if (st && !VALID_RECORD_STATUSES.has(st.toUpperCase())) {
      throw AppError.badRequest('Invalid record status. Allowed values: ACTIVE, MONITORED, ARCHIVED.');
    }
  }

  const lastDate = data.last_checkup_date !== undefined
    ? normalizeDate(data.last_checkup_date, 'Last Examination Date')
    : undefined;
  const nextDate = data.next_checkup_date !== undefined
    ? normalizeDate(data.next_checkup_date, 'Next Scheduled Review')
    : undefined;

  if (isCreate) {
    const hasClinicalContent = [
      data.diagnosis,
      data.medical_conditions,
      data.treatment_details,
      data.checkup_details,
      data.current_medications,
      data.medical_history,
      data.allergies,
      data.medical_notes
    ].some((v) => nullIfBlank(v) !== null);

    if (!hasClinicalContent) {
      throw AppError.badRequest(
        'Please enter at least a clinical diagnosis, condition, checkup finding, or treatment detail.'
      );
    }
  }

  return { lastDate, nextDate };
}

/**
 * Retrieves the medical officer's authenticated staff profile and assigned facility
 */
async function getMedicalOfficerProfile(staffId) {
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
    throw AppError.notFound('Medical Officer staff record or prison assignment not found.');
  }

  return rows[0];
}

async function resolveMedicalPrisonId(staffId) {
  const [staffRows] = await pool.query(
    'SELECT prison_id FROM staff WHERE staff_id = ?',
    [staffId]
  );
  if (!staffRows.length || !staffRows[0].prison_id) {
    throw AppError.forbidden('Medical officer is not assigned to an active prison facility.');
  }
  return staffRows[0].prison_id;
}

/**
 * Calculates actual institutional clinical statistics from inmate & medicalrecord tables
 */
async function getMedicalStatistics(staffId) {
  const prisonId = await resolveMedicalPrisonId(staffId);

  const [[inmateStats]] = await pool.query(
    `SELECT COUNT(*) AS totalInmates
     FROM inmate
     WHERE prison_id = ? AND inmate_status = 'ACTIVE'`,
    [prisonId]
  );

  const [[recStats]] = await pool.query(
    `SELECT
      COUNT(*) AS totalMedicalRecords,
      SUM(CASE WHEN m.status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeMedicalRecords,
      SUM(CASE WHEN m.status = 'MONITORED' THEN 1 ELSE 0 END) AS monitoredRecords,
      SUM(CASE WHEN m.status = 'ARCHIVED' THEN 1 ELSE 0 END) AS archivedRecords,
      SUM(CASE WHEN m.status IN ('ACTIVE', 'MONITORED') AND ${ATTENTION_CONDITION_SQL} THEN 1 ELSE 0 END) AS requiringAttention,
      SUM(CASE WHEN m.status IN ('ACTIVE', 'MONITORED') AND (
        (m.treatment_details IS NOT NULL AND TRIM(m.treatment_details) <> '')
        OR (m.current_medications IS NOT NULL AND TRIM(m.current_medications) <> '')
      ) THEN 1 ELSE 0 END) AS activeTreatments,
      SUM(CASE WHEN m.status IN ('ACTIVE', 'MONITORED') AND m.next_checkup_date IS NOT NULL
        AND m.next_checkup_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 14 DAY)
        THEN 1 ELSE 0 END) AS upcomingReviews
     FROM medicalrecord m
     WHERE m.prison_id = ?`,
    [prisonId]
  );

  return {
    totalInmates: Number(inmateStats?.totalInmates) || 0,
    totalMedicalRecords: Number(recStats?.totalMedicalRecords) || 0,
    activeMedicalRecords: Number(recStats?.activeMedicalRecords) || 0,
    monitoredRecords: Number(recStats?.monitoredRecords) || 0,
    archivedRecords: Number(recStats?.archivedRecords) || 0,
    requiringAttention: Number(recStats?.requiringAttention) || 0,
    activeTreatments: Number(recStats?.activeTreatments) || 0,
    upcomingReviews: Number(recStats?.upcomingReviews) || 0,
    // Legacy compatibility fields for removed sub-modules
    appointmentsToday: 0,
    pendingAssessments: 0,
    pendingMedications: 0,
    emergencyCases: 0,
    pendingReferrals: 0
  };
}

/**
 * Returns comprehensive overview for the Medical Officer Dashboard using real DB data
 */
async function getMedicalOverview(staffId) {
  const profile = await getMedicalOfficerProfile(staffId);
  const statistics = await getMedicalStatistics(staffId);
  const prisonId = profile.prison_id;

  const [recentRecords] = await pool.query(
    `SELECT
      m.medical_record_id, m.record_reference, m.inmate_id, m.blood_group, m.diagnosis,
      m.treatment_details, m.current_medications, m.allergies, m.medical_conditions, m.status,
      DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
      DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      m.updated_at,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
      p.prison_name,
      s.full_name AS assigned_officer_name
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    JOIN prison p ON m.prison_id = p.prison_id
    LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
    WHERE m.prison_id = ?
    ORDER BY m.record_date DESC, m.created_at DESC
    LIMIT 6`,
    [prisonId]
  );

  const [recentlyUpdatedRecords] = await pool.query(
    `SELECT
      m.medical_record_id, m.record_reference, m.inmate_id, m.diagnosis, m.treatment_details, m.status,
      DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      m.updated_at,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    WHERE m.prison_id = ?
    ORDER BY m.updated_at DESC
    LIMIT 5`,
    [prisonId]
  );

  const [upcomingReviews] = await pool.query(
    `SELECT
      m.medical_record_id, m.record_reference, m.inmate_id, m.diagnosis,
      m.current_medications, m.treatment_details, m.allergies, m.medical_conditions, m.status,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    WHERE m.prison_id = ? AND m.status IN ('ACTIVE', 'MONITORED') AND ${ATTENTION_CONDITION_SQL}
    ORDER BY (m.next_checkup_date IS NULL) ASC, m.next_checkup_date ASC, m.updated_at DESC
    LIMIT 6`,
    [prisonId]
  );

  const [activeTreatments] = await pool.query(
    `SELECT
      m.medical_record_id, m.record_reference, m.inmate_id, m.diagnosis,
      m.treatment_details, m.current_medications, m.status,
      DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    WHERE m.prison_id = ? AND m.status IN ('ACTIVE', 'MONITORED')
      AND (
        (m.treatment_details IS NOT NULL AND TRIM(m.treatment_details) <> '')
        OR (m.current_medications IS NOT NULL AND TRIM(m.current_medications) <> '')
      )
    ORDER BY m.updated_at DESC
    LIMIT 6`,
    [prisonId]
  );

  return {
    profile,
    statistics,
    recentRecords,
    recentlyUpdatedRecords,
    upcomingReviews,
    activeTreatmentPlans: activeTreatments,
    // Legacy compatibility keys
    todayAppointments: [],
    activeEmergencies: [],
    urgentReviews: upcomingReviews,
    systemDate: new Date().toISOString().split('T')[0]
  };
}

/**
 * Lists active inmates in the Medical Officer's authorized prison facility
 */
async function getInmatesList(prisonId, search = '', limit = 200) {
  const safeLimit = Math.min(Math.max(Number(limit) || 200, 1), 500);
  let query = `
    SELECT
      i.inmate_id,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS full_name,
      i.first_name,
      i.last_name,
      i.NIC,
      DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      i.gender,
      i.photo,
      DATE_FORMAT(i.admission_date, '%Y-%m-%d') AS admission_date,
      i.inmate_status,
      i.legal_status,
      i.prison_id,
      p.prison_name,
      i.cell_id,
      c.cell_number,
      c.block
    FROM inmate i
    JOIN prison p ON i.prison_id = p.prison_id
    LEFT JOIN cell c ON i.cell_id = c.cell_id
    WHERE i.prison_id = ? AND i.inmate_status = 'ACTIVE'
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
 * Lists Prisoner Medical Records with search, status, blood group, attention filter & pagination
 */
async function listMedicalRecords({
  prisonId,
  search = '',
  status = '',
  bloodGroup = '',
  attentionOnly = '',
  page = 1,
  limit = 15
}) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 15, 1), 100);

  const whereClauses = ['m.prison_id = ?'];
  const params = [prisonId];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    whereClauses.push(
      '(i.inmate_number LIKE ? OR i.full_name LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR m.record_reference LIKE ? OR m.diagnosis LIKE ? OR m.medical_conditions LIKE ? OR m.treatment_details LIKE ?)'
    );
    params.push(term, term, term, term, term, term, term, term);
  }

  if (status && String(status).trim()) {
    whereClauses.push('m.status = ?');
    params.push(String(status).trim().toUpperCase());
  }

  if (bloodGroup && String(bloodGroup).trim()) {
    whereClauses.push('m.blood_group = ?');
    params.push(String(bloodGroup).trim().toUpperCase());
  }

  if (String(attentionOnly).toLowerCase() === 'true' || attentionOnly === '1') {
    whereClauses.push(`m.status IN ('ACTIVE', 'MONITORED') AND ${ATTENTION_CONDITION_SQL}`);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM medicalrecord m
     JOIN inmate i ON m.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = Number(cntRows[0]?.total || 0);

  const offset = (safePage - 1) * safeLimit;
  const [rows] = await pool.query(
    `SELECT
      m.medical_record_id, m.record_reference, m.inmate_id, m.prison_id, m.assigned_medical_officer_id,
      m.blood_group, m.allergies, m.medical_conditions, m.medical_history,
      m.current_medications, m.diagnosis, m.checkup_details, m.treatment_details,
      m.medical_notes, m.status,
      DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
      m.created_at, m.updated_at,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
      DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      i.gender,
      p.prison_name,
      c.cell_number,
      c.block,
      s.full_name AS assigned_officer_name, s.designation AS assigned_officer_designation
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    JOIN prison p ON m.prison_id = p.prison_id
    LEFT JOIN cell c ON i.cell_id = c.cell_id
    LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
    ${whereSql}
    ORDER BY m.updated_at DESC, m.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    records: rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1)
    }
  };
}

/**
 * Gets a single medical record by ID (strictly prison-scoped)
 */
async function getMedicalRecordById(recordId, prisonId) {
  const [rows] = await pool.query(
    `SELECT
      m.medical_record_id, m.record_reference, m.inmate_id, m.prison_id, m.assigned_medical_officer_id,
      m.blood_group, m.allergies, m.medical_conditions, m.medical_history,
      m.current_medications, m.diagnosis, m.checkup_details, m.treatment_details,
      m.medical_notes, m.status,
      DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
      m.created_at, m.updated_at,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
      i.NIC AS inmate_nic,
      DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      i.gender,
      i.photo,
      DATE_FORMAT(i.admission_date, '%Y-%m-%d') AS admission_date,
      i.inmate_status,
      i.legal_status,
      p.prison_name,
      c.cell_number,
      c.block,
      s.full_name AS assigned_officer_name, s.designation AS assigned_officer_designation
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    JOIN prison p ON m.prison_id = p.prison_id
    LEFT JOIN cell c ON i.cell_id = c.cell_id
    LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
    WHERE m.medical_record_id = ? AND m.prison_id = ?`,
    [recordId, prisonId]
  );

  if (!rows.length) {
    throw AppError.notFound('Medical record not found or access restricted to your facility.');
  }

  return rows[0];
}

/**
 * Creates and persists a new medical record for an authorized inmate in MySQL
 */
async function createMedicalRecord(data, staffId, prisonId, auditMeta = {}) {
  const inmateId = nullIfBlank(data.inmate_id);
  if (!inmateId) {
    throw AppError.badRequest('Please select a valid inmate.');
  }

  const [inmateRows] = await pool.query(
    'SELECT inmate_id, prison_id, inmate_status FROM inmate WHERE inmate_id = ?',
    [inmateId]
  );
  if (!inmateRows.length) {
    throw AppError.notFound('Selected inmate was not found.');
  }
  if (inmateRows[0].prison_id !== prisonId) {
    throw AppError.forbidden('Access denied. Selected inmate belongs to a different prison facility.');
  }
  if (inmateRows[0].inmate_status !== 'ACTIVE') {
    throw AppError.badRequest(`Cannot create medical record for inmate with status "${inmateRows[0].inmate_status}".`);
  }

  const { lastDate, nextDate } = validateClinicalFields(data, { isCreate: true });
  const recordDate = data.record_date !== undefined
    ? normalizeDate(data.record_date, 'Record Date')
    : new Date().toISOString().split('T')[0];

  const bloodGroup = nullIfBlank(data.blood_group)?.toUpperCase() || null;
  const status = nullIfBlank(data.status)?.toUpperCase() || 'ACTIVE';

  const medicalRecordId = await generateNextCode('MEDICAL_RECORD');
  const seqSuffix = medicalRecordId.replace(/^MED/, '');
  const recordReference = nullIfBlank(data.record_reference) || `MED-REC-${new Date().getFullYear()}-${seqSuffix}`;

  await pool.execute(
    `INSERT INTO medicalrecord (
      medical_record_id, record_reference, inmate_id, prison_id, assigned_medical_officer_id,
      blood_group, allergies, medical_conditions, medical_history, current_medications,
      diagnosis, checkup_details, treatment_details, medical_notes, status,
      last_checkup_date, next_checkup_date, record_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      medicalRecordId,
      recordReference,
      inmateId,
      prisonId,
      staffId,
      bloodGroup,
      nullIfBlank(data.allergies),
      nullIfBlank(data.medical_conditions),
      nullIfBlank(data.medical_history),
      nullIfBlank(data.current_medications),
      nullIfBlank(data.diagnosis),
      nullIfBlank(data.checkup_details),
      nullIfBlank(data.treatment_details),
      nullIfBlank(data.medical_notes),
      status,
      lastDate !== undefined ? lastDate : new Date().toISOString().split('T')[0],
      nextDate !== undefined ? nextDate : null,
      recordDate
    ]
  );

  await logAuditEvent({
    userId: auditMeta.userId || null,
    actionType: 'CREATE_MEDICAL_RECORD',
    ipAddress: auditMeta.ipAddress || null,
    userAgent: auditMeta.userAgent || null,
    details: { medicalRecordId, recordReference, inmateId, prisonId, staffId }
  });

  return getMedicalRecordById(medicalRecordId, prisonId);
}

/**
 * Updates an existing medical record (explicit field updates so empty strings clear nullable columns safely)
 */
async function updateMedicalRecord(recordId, data, staffId, prisonId, auditMeta = {}) {
  await getMedicalRecordById(recordId, prisonId);

  const { lastDate, nextDate } = validateClinicalFields(data, { isCreate: false });

  const updates = [];
  const params = [];

  const textColumns = [
    'allergies',
    'medical_conditions',
    'medical_history',
    'current_medications',
    'diagnosis',
    'checkup_details',
    'treatment_details',
    'medical_notes'
  ];

  for (const col of textColumns) {
    if (Object.prototype.hasOwnProperty.call(data, col)) {
      updates.push(`${col} = ?`);
      params.push(nullIfBlank(data[col]));
    }
  }

  if (Object.prototype.hasOwnProperty.call(data, 'blood_group')) {
    const bg = nullIfBlank(data.blood_group);
    updates.push('blood_group = ?');
    params.push(bg ? bg.toUpperCase() : null);
  }

  if (Object.prototype.hasOwnProperty.call(data, 'status')) {
    const st = nullIfBlank(data.status);
    if (!st) {
      throw AppError.badRequest('Record status cannot be empty.');
    }
    updates.push('status = ?');
    params.push(st.toUpperCase());
  }

  if (Object.prototype.hasOwnProperty.call(data, 'last_checkup_date')) {
    updates.push('last_checkup_date = ?');
    params.push(lastDate);
  }

  if (Object.prototype.hasOwnProperty.call(data, 'next_checkup_date')) {
    updates.push('next_checkup_date = ?');
    params.push(nextDate);
  }

  if (Object.prototype.hasOwnProperty.call(data, 'record_date')) {
    const recDate = normalizeDate(data.record_date, 'Record Date');
    if (recDate) {
      updates.push('record_date = ?');
      params.push(recDate);
    }
  }

  if (updates.length === 0) {
    throw AppError.badRequest('No valid fields provided to update.');
  }

  updates.push('assigned_medical_officer_id = ?');
  params.push(staffId);

  params.push(recordId, prisonId);

  await pool.execute(
    `UPDATE medicalrecord SET ${updates.join(', ')} WHERE medical_record_id = ? AND prison_id = ?`,
    params
  );

  await logAuditEvent({
    userId: auditMeta.userId || null,
    actionType: 'UPDATE_MEDICAL_RECORD',
    ipAddress: auditMeta.ipAddress || null,
    userAgent: auditMeta.userAgent || null,
    details: { recordId, prisonId, staffId, updatedFields: Object.keys(data) }
  });

  return getMedicalRecordById(recordId, prisonId);
}

/**
 * Status-based deactivation/archiving or reactivation (preserves clinical audit history)
 */
async function updateMedicalRecordStatus(recordId, newStatus, reason, staffId, prisonId, auditMeta = {}) {
  const existing = await getMedicalRecordById(recordId, prisonId);
  const normalizedStatus = nullIfBlank(newStatus)?.toUpperCase();
  if (!normalizedStatus || !VALID_RECORD_STATUSES.has(normalizedStatus)) {
    throw AppError.badRequest('Invalid record status. Allowed values: ACTIVE, MONITORED, ARCHIVED.');
  }

  if (existing.status === normalizedStatus) {
    return existing;
  }

  await pool.execute(
    `UPDATE medicalrecord
     SET status = ?, assigned_medical_officer_id = ?
     WHERE medical_record_id = ? AND prison_id = ?`,
    [normalizedStatus, staffId, recordId, prisonId]
  );

  await logAuditEvent({
    userId: auditMeta.userId || null,
    actionType: normalizedStatus === 'ARCHIVED' ? 'ARCHIVE_MEDICAL_RECORD' : 'UPDATE_MEDICAL_RECORD_STATUS',
    ipAddress: auditMeta.ipAddress || null,
    userAgent: auditMeta.userAgent || null,
    details: {
      recordId,
      previousStatus: existing.status,
      newStatus: normalizedStatus,
      reason: nullIfBlank(reason),
      prisonId,
      staffId
    }
  });

  return getMedicalRecordById(recordId, prisonId);
}

/**
 * Aggregates complete chronological clinical medical history for an inmate from `medicalrecord`
 */
async function getInmateMedicalHistory(inmateId, prisonId) {
  const [inmateRows] = await pool.query(
    `SELECT
      i.inmate_id,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
      DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      i.gender,
      i.photo,
      DATE_FORMAT(i.admission_date, '%Y-%m-%d') AS admission_date,
      i.inmate_status,
      i.legal_status,
      p.prison_id,
      p.prison_name,
      c.cell_number,
      c.block
     FROM inmate i
     JOIN prison p ON i.prison_id = p.prison_id
     LEFT JOIN cell c ON i.cell_id = c.cell_id
     WHERE i.inmate_id = ? AND i.prison_id = ?`,
    [inmateId, prisonId]
  );

  if (!inmateRows.length) {
    throw AppError.notFound('Inmate not found or not in authorized prison facility.');
  }

  const [records] = await pool.query(
    `SELECT
      m.medical_record_id, m.record_reference, m.inmate_id, m.prison_id, m.assigned_medical_officer_id,
      m.blood_group, m.allergies, m.medical_conditions, m.medical_history,
      m.current_medications, m.diagnosis, m.checkup_details, m.treatment_details,
      m.medical_notes, m.status,
      DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
      m.created_at, m.updated_at,
      s.full_name AS assigned_officer_name, s.designation AS assigned_officer_designation
     FROM medicalrecord m
     LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
     WHERE m.inmate_id = ? AND m.prison_id = ?
     ORDER BY COALESCE(m.last_checkup_date, m.record_date) DESC, m.created_at DESC`,
    [inmateId, prisonId]
  );

  const latestRecord = records[0] || null;
  const inmateSummary = {
    ...inmateRows[0],
    blood_group: latestRecord?.blood_group || null,
    allergies: latestRecord?.allergies || null,
    medical_conditions: latestRecord?.medical_conditions || null,
    latest_diagnosis: latestRecord?.diagnosis || null
  };

  return {
    inmate: inmateSummary,
    records,
    treatments: records.filter((r) => Boolean(r.treatment_details || r.current_medications)),
    assessments: [],
    medications: [],
    appointments: [],
    emergencies: [],
    referrals: []
  };
}

/**
 * Generates real clinical reports strictly from `medicalrecord` and `inmate`
 */
async function getMedicalReports({ prisonId, reportType = 'RECORDS', startDate, endDate }) {
  const start = startDate ? normalizeDate(startDate, 'Start Date') : '2026-01-01';
  const end = endDate ? normalizeDate(endDate, 'End Date') : new Date().toISOString().split('T')[0];

  const [summaryRow] = await pool.query(
    `SELECT
      COUNT(*) AS totalMedicalProfiles,
      SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeRecords,
      SUM(CASE WHEN status = 'MONITORED' THEN 1 ELSE 0 END) AS monitoredRecords,
      SUM(CASE WHEN status = 'ARCHIVED' THEN 1 ELSE 0 END) AS archivedRecords,
      SUM(CASE WHEN (treatment_details IS NOT NULL AND TRIM(treatment_details) <> '')
        OR (current_medications IS NOT NULL AND TRIM(current_medications) <> '') THEN 1 ELSE 0 END) AS treatmentsAdministered,
      SUM(CASE WHEN status IN ('ACTIVE', 'MONITORED') AND ${ATTENTION_CONDITION_SQL.replace(/m\./g, '')} THEN 1 ELSE 0 END) AS requiringAttention
     FROM medicalrecord
     WHERE prison_id = ? AND record_date BETWEEN ? AND ?`,
    [prisonId, start, end]
  );

  const normalizedType = String(reportType || 'RECORDS').toUpperCase();
  const extraWhere = [];
  if (normalizedType === 'TREATMENTS') {
    extraWhere.push(
      `((m.treatment_details IS NOT NULL AND TRIM(m.treatment_details) <> '') OR (m.current_medications IS NOT NULL AND TRIM(m.current_medications) <> ''))`
    );
  } else if (normalizedType === 'ATTENTION_REQUIRED') {
    extraWhere.push(`m.status IN ('ACTIVE', 'MONITORED') AND ${ATTENTION_CONDITION_SQL}`);
  } else if (normalizedType === 'ACTIVE_CASES') {
    extraWhere.push(`m.status IN ('ACTIVE', 'MONITORED')`);
  }

  const extraSql = extraWhere.length ? `AND ${extraWhere.join(' AND ')}` : '';

  const [data] = await pool.query(
    `SELECT
      m.medical_record_id,
      m.record_reference,
      m.inmate_id,
      i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
      m.blood_group,
      m.allergies,
      m.medical_conditions,
      m.diagnosis,
      m.treatment_details,
      m.current_medications,
      m.status,
      DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
      DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
      DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
      s.full_name AS assigned_officer_name
     FROM medicalrecord m
     JOIN inmate i ON m.inmate_id = i.inmate_id
     LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
     WHERE m.prison_id = ? AND m.record_date BETWEEN ? AND ?
     ${extraSql}
     ORDER BY m.record_date DESC, m.updated_at DESC`,
    [prisonId, start, end]
  );

  return {
    reportType: normalizedType,
    dateRange: { startDate: start, endDate: end },
    summary: {
      totalMedicalProfiles: Number(summaryRow[0]?.totalMedicalProfiles || 0),
      activeRecords: Number(summaryRow[0]?.activeRecords || 0),
      monitoredRecords: Number(summaryRow[0]?.monitoredRecords || 0),
      archivedRecords: Number(summaryRow[0]?.archivedRecords || 0),
      treatmentsAdministered: Number(summaryRow[0]?.treatmentsAdministered || 0),
      requiringAttention: Number(summaryRow[0]?.requiringAttention || 0)
    },
    data
  };
}

// Legacy stub exports retained for removed routes/tests compatibility
async function listAssessments({ page = 1, limit = 15 } = {}) {
  return { assessments: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function createAssessment() {
  return { success: true, message: 'Medical assessment module has been removed.' };
}
async function listAppointments({ page = 1, limit = 15 } = {}) {
  return { appointments: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function scheduleAppointment() {
  return { success: true, message: 'Medical appointment module has been removed.' };
}
async function updateAppointmentStatus() {
  return { success: true, message: 'Medical appointment module has been removed.' };
}
async function listMedications({ page = 1, limit = 15 } = {}) {
  return { medications: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function prescribeMedication() {
  return { success: true, message: 'Medical medication module has been removed.' };
}
async function updateMedicationStatus() {
  return { success: true, message: 'Medical medication module has been removed.' };
}
async function listEmergencies({ page = 1, limit = 15 } = {}) {
  return { emergencies: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function createEmergency() {
  return { success: true, message: 'Medical emergency module has been removed.' };
}
async function updateEmergency() {
  return { success: true, message: 'Medical emergency module has been removed.' };
}
async function listReferrals({ page = 1, limit = 15 } = {}) {
  return { referrals: [], pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 } };
}
async function createReferral() {
  return { success: true, message: 'Medical referral module has been removed.' };
}
async function updateReferral() {
  return { success: true, message: 'Medical referral module has been removed.' };
}
async function getNotifications() {
  return { notifications: [], unreadCount: 0 };
}
async function markNotificationRead() {
  return { success: true };
}
async function markAllNotificationsRead() {
  return { success: true };
}

module.exports = {
  getMedicalOfficerProfile,
  getMedicalStatistics,
  getMedicalOverview,
  getInmatesList,
  listMedicalRecords,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  updateMedicalRecordStatus,
  listAssessments,
  createAssessment,
  getInmateMedicalHistory,
  listAppointments,
  scheduleAppointment,
  updateAppointmentStatus,
  listMedications,
  prescribeMedication,
  updateMedicationStatus,
  listEmergencies,
  createEmergency,
  updateEmergency,
  listReferrals,
  createReferral,
  updateReferral,
  getMedicalReports,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
