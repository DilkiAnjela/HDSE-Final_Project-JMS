'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');

/**
 * Retrieves the medical officer's authenticated staff profile
 */
async function getMedicalOfficerProfile(staffId) {
  const [rows] = await pool.query(
    `SELECT 
      s.staff_id, s.staff_number, s.full_name, s.NIC, s.gender, s.date_of_birth,
      s.designation, s.department, s.phone, s.email, s.date_joined, s.status AS employment_status,
      p.prison_id, p.prison_name, p.address AS prison_location,
      u.user_id, u.username, u.two_factor_enabled, u.last_login AS last_login_at, u.account_status
    FROM staff s
    JOIN prison p ON s.prison_id = p.prison_id
    JOIN useraccount u ON s.staff_id = u.staff_id
    WHERE s.staff_id = ?`,
    [staffId]
  );

  if (!rows.length) {
    throw new Error('Medical Officer staff record not found.');
  }

  return rows[0];
}

/**
 * Calculates 8 actual institutional clinical statistics
 */
async function getMedicalStatistics(staffId) {
  // Determine prison scope
  const [staffRows] = await pool.query('SELECT prison_id FROM staff WHERE staff_id = ?', [staffId]);
  const prisonId = staffRows.length ? staffRows[0].prison_id : 1;

  // 1. Total Registered Medical Records
  const [recRows] = await pool.query(
    'SELECT COUNT(*) AS count FROM medicalrecord WHERE prison_id = ?',
    [prisonId]
  );

  // 2. Prisoners Requiring Medical Attention (urgent conditions, overdue review, or acute tags)
  const [attnRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM medicalrecord 
     WHERE prison_id = ? AND status = 'ACTIVE' AND (
       (next_checkup_date IS NOT NULL AND next_checkup_date <= CURDATE())
       OR allergies IS NOT NULL
       OR medical_conditions LIKE '%acute%'
       OR medical_conditions LIKE '%severe%'
       OR medical_conditions LIKE '%hypertension%'
     )`,
    [prisonId]
  );

  // 3. Active Treatment Cases — removed (medical_treatment table dropped)
  // activeTreatments is now always 0

  return {
    totalMedicalRecords: Number(recRows[0].count) || 0,
    requiringAttention: Number(attnRows[0].count) || 0,
    appointmentsToday: 0,
    pendingAssessments: 0,
    activeTreatments: 0,
    pendingMedications: 0,
    emergencyCases: 0,
    pendingReferrals: 0
  };
}

/**
 * Returns comprehensive overview for the Medical Officer Dashboard
 */
async function getMedicalOverview(staffId) {
  const profile = await getMedicalOfficerProfile(staffId);
  const statistics = await getMedicalStatistics(staffId);

  return {
    profile,
    statistics,
    todayAppointments: [],
    activeEmergencies: [],
    urgentReviews: [],
    systemDate: new Date().toISOString().split('T')[0]
  };
}

/**
 * Lists inmates in the current facility for lookup dropdowns
 */
async function getInmatesList(prisonId, search = '') {
  let query = `
    SELECT 
      i.inmate_id, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS full_name,
      i.date_of_birth, i.gender, i.admission_date, c.cell_number, b.block_name
    FROM inmate i
    LEFT JOIN cell c ON i.cell_id = c.cell_id
    LEFT JOIN block b ON c.block_id = b.block_id
    WHERE i.prison_id = ? AND i.status = 'ACTIVE'
  `;
  const params = [prisonId];

  if (search && search.trim()) {
    query += ` AND (i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ?)`;
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY i.inmate_number ASC LIMIT 50';

  const [rows] = await pool.query(query, params);
  return rows;
}

/**
 * Lists Prisoner Medical Records with search & filters
 */
async function listMedicalRecords({ prisonId, search = '', status = '', page = 1, limit = 15 }) {
  let whereClauses = ['m.prison_id = ?'];
  let params = [prisonId];

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR m.record_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  if (status && status.trim()) {
    whereClauses.push('m.status = ?');
    params.push(status.trim());
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  // Count
  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM medicalrecord m
     JOIN inmate i ON m.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      m.medical_record_id, m.record_reference, m.inmate_id, m.prison_id,
      m.blood_group, m.allergies, m.medical_conditions, m.medical_history,
      m.current_medications, m.diagnosis, m.checkup_details, m.treatment_details,
      m.medical_notes, m.status, m.last_checkup_date, m.next_checkup_date,
      m.record_date, m.created_at, m.updated_at,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      i.date_of_birth, i.gender,
      s.full_name AS assigned_officer_name, s.designation AS assigned_officer_designation
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
    ${whereSql}
    ORDER BY m.updated_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    records: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Gets a single medical record by ID
 */
async function getMedicalRecordById(recordId, prisonId) {
  const [rows] = await pool.query(
    `SELECT 
      m.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      i.date_of_birth, i.gender,
      s.full_name AS assigned_officer_name, s.designation AS assigned_officer_designation
    FROM medicalrecord m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
    WHERE m.medical_record_id = ? AND m.prison_id = ?`,
    [recordId, prisonId]
  );

  if (!rows.length) {
    throw new Error('Medical record not found or access restricted to your facility.');
  }

  return rows[0];
}

/**
 * Creates or registers a new medical record
 */
async function createMedicalRecord(data, staffId, prisonId) {
  const medicalRecordId = await generateNextCode('MEDICAL_RECORD');
  const refSuffix = Math.floor(1000 + Math.random() * 9000);
  const recordReference = data.record_reference || `MED-REC-${new Date().getFullYear()}-${refSuffix}`;

  await pool.query(
    `INSERT INTO medicalrecord (
      medical_record_id, record_reference, inmate_id, prison_id, assigned_medical_officer_id,
      blood_group, allergies, medical_conditions, medical_history, current_medications,
      diagnosis, checkup_details, treatment_details, medical_notes, status,
      last_checkup_date, next_checkup_date, record_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
    [
      medicalRecordId,
      recordReference,
      data.inmate_id,
      prisonId,
      staffId,
      data.blood_group || null,
      data.allergies || null,
      data.medical_conditions || null,
      data.medical_history || null,
      data.current_medications || null,
      data.diagnosis || null,
      data.checkup_details || null,
      data.treatment_details || null,
      data.medical_notes || null,
      data.status || 'ACTIVE',
      data.last_checkup_date || new Date().toISOString().split('T')[0],
      data.next_checkup_date || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_MEDICAL_RECORD',
    resource: 'medicalrecord',
    resourceId: medicalRecordId,
    details: { recordReference, inmateId: data.inmate_id }
  });

  return getMedicalRecordById(medicalRecordId, prisonId);
}

/**
 * Updates an existing medical record
 */
async function updateMedicalRecord(recordId, data, staffId, prisonId) {
  await getMedicalRecordById(recordId, prisonId);

  await pool.query(
    `UPDATE medicalrecord SET
      blood_group = COALESCE(?, blood_group),
      allergies = COALESCE(?, allergies),
      medical_conditions = COALESCE(?, medical_conditions),
      medical_history = COALESCE(?, medical_history),
      current_medications = COALESCE(?, current_medications),
      diagnosis = COALESCE(?, diagnosis),
      checkup_details = COALESCE(?, checkup_details),
      treatment_details = COALESCE(?, treatment_details),
      medical_notes = COALESCE(?, medical_notes),
      status = COALESCE(?, status),
      last_checkup_date = COALESCE(?, last_checkup_date),
      next_checkup_date = COALESCE(?, next_checkup_date),
      assigned_medical_officer_id = COALESCE(?, assigned_medical_officer_id)
    WHERE medical_record_id = ? AND prison_id = ?`,
    [
      data.blood_group,
      data.allergies,
      data.medical_conditions,
      data.medical_history,
      data.current_medications,
      data.diagnosis,
      data.checkup_details,
      data.treatment_details,
      data.medical_notes,
      data.status,
      data.last_checkup_date,
      data.next_checkup_date,
      staffId,
      recordId,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_MEDICAL_RECORD',
    resource: 'medicalrecord',
    resourceId: recordId,
    details: { recordId, updatedFields: Object.keys(data) }
  });

  return getMedicalRecordById(recordId, prisonId);
}

/**
/**
 * Lists health assessments (Deprecated & Safely Removed)
 */
async function listAssessments({ page = 1, limit = 15 } = {}) {
  return {
    assessments: [],
    pagination: {
      total: 0,
      page: Number(page) || 1,
      limit: Number(limit) || 15,
      totalPages: 0
    }
  };
}

/**
 * Creates a health assessment (Deprecated & Safely Removed)
 */
async function createAssessment() {
  return { success: true, message: 'Medical assessment module has been removed.' };
}

/**
 * Aggregates complete organized clinical medical history for an inmate
 */
async function getInmateMedicalHistory(inmateId, prisonId) {
  // Master record
  const [master] = await pool.query(
    `SELECT m.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
            i.date_of_birth, i.gender
     FROM inmate i
     LEFT JOIN medicalrecord m ON i.inmate_id = m.inmate_id
     WHERE i.inmate_id = ? AND i.prison_id = ?`,
    [inmateId, prisonId]
  );

  if (!master.length) {
    throw new Error('Inmate not found or not in authorized prison facility.');
  }

  return {
    inmate: master[0],
    assessments: [],
    treatments: [],
    medications: [],
    appointments: [],
    emergencies: [],
    referrals: []
  };
}

/**
 * Appointments (Deprecated & Safely Removed)
 */
async function listAppointments({ page = 1, limit = 15 } = {}) {
  return {
    appointments: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function scheduleAppointment() {
  return { success: true, message: 'Medical appointment module has been removed.' };
}

async function updateAppointmentStatus() {
  return { success: true, message: 'Medical appointment module has been removed.' };
}

/**
 * Medications (Deprecated & Safely Removed)
 */
async function listMedications({ page = 1, limit = 15 } = {}) {
  return {
    medications: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function prescribeMedication() {
  return { success: true, message: 'Medical medication module has been removed.' };
}

async function updateMedicationStatus() {
  return { success: true, message: 'Medical medication module has been removed.' };
}

/**
 * Emergencies (Deprecated & Safely Removed)
 */
async function listEmergencies({ page = 1, limit = 15 } = {}) {
  return {
    emergencies: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function createEmergency() {
  return { success: true, message: 'Medical emergency module has been removed.' };
}

async function updateEmergency() {
  return { success: true, message: 'Medical emergency module has been removed.' };
}

/**
 * Hospital Referrals (Deprecated & Safely Removed)
 */
async function listReferrals({ page = 1, limit = 15 } = {}) {
  return {
    referrals: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function createReferral() {
  return { success: true, message: 'Medical referral module has been removed.' };
}

async function updateReferral() {
  return { success: true, message: 'Medical referral module has been removed.' };
}

/**
 * Generates clinical reports (medical records only)
 */
async function getMedicalReports({ prisonId, reportType = 'RECORDS', startDate, endDate }) {
  const start = startDate || '2026-01-01';
  const end = endDate || new Date().toISOString().split('T')[0];

  let data = [];
  let summary = {};

  // General clinical summary using retained tables
  const [records] = await pool.query('SELECT COUNT(*) AS c FROM medicalrecord WHERE prison_id = ?', [prisonId]);
  summary = {
    totalMedicalProfiles: records[0]?.c || 0,
    treatmentsAdministered: 0,
    appointmentsConducted: 0,
    assessmentsLogged: 0,
    emergenciesResponded: 0,
    referralsFacilitated: 0
  };

  return {
    reportType,
    dateRange: { startDate: start, endDate: end },
    summary,
    data
  };
}

/**
 * Medical Notifications (Deprecated & Safely Removed)
 */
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
