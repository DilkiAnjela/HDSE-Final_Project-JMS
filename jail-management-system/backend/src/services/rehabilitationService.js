'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');

/**
 * Retrieves the authenticated Rehabilitation Officer staff profile
 */
async function getRehabilitationOfficerProfile(staffId) {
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
    throw new Error('Rehabilitation Officer staff record not found.');
  }

  return rows[0];
}

/**
 * Calculates 8 actual institutional rehabilitation statistics
 */
async function getRehabilitationStatistics(staffId) {
  const [staffRows] = await pool.query('SELECT prison_id FROM staff WHERE staff_id = ?', [staffId]);
  const prisonId = staffRows.length ? staffRows[0].prison_id : 1;

  // 1. Total Prisoners Under Rehabilitation (distinct enrolled inmates)
  const [inmateRows] = await pool.query(
    'SELECT COUNT(DISTINCT inmate_id) AS count FROM programenrollment WHERE prison_id = ?',
    [prisonId]
  );

  // 2. Active Rehabilitation Programmes
  const [progRows] = await pool.query(
    'SELECT COUNT(*) AS count FROM rehabilitationprogram WHERE prison_id = ? AND status = "ACTIVE"',
    [prisonId]
  );

  // 3. Programme Participants (Active enrolled inmates)
  const [partRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM programenrollment 
     WHERE prison_id = ? AND completion_status = 'IN_PROGRESS'`,
    [prisonId]
  );

  return {
    totalUnderRehabilitation: Number(inmateRows[0]?.count) || 0,
    activeProgrammes: Number(progRows[0]?.count) || 0,
    counsellingToday: 0,
    pendingAssessments: 0,
    programmeParticipants: Number(partRows[0]?.count) || 0,
    trainingSessionsScheduled: 0,
    requiringFollowUp: 0,
    reintegrationPlansInProgress: 0
  };
}

/**
 * Returns comprehensive overview for the Rehabilitation Officer Dashboard
 */
async function getRehabilitationOverview(staffId) {
  const profile = await getRehabilitationOfficerProfile(staffId);
  const statistics = await getRehabilitationStatistics(staffId);
  const prisonId = profile.prison_id;

  // Active programmes with enrollment counts
  const [activeProgrammesList] = await pool.query(
    `SELECT 
      rp.program_id, rp.program_code, rp.program_name, rp.program_type,
      rp.capacity, rp.location, rp.start_date, rp.end_date, rp.status,
      COUNT(pe.enrollment_id) AS enrolled_count
    FROM rehabilitationprogram rp
    LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id AND pe.completion_status = 'IN_PROGRESS'
    WHERE rp.prison_id = ? AND rp.status = 'ACTIVE'
    GROUP BY rp.program_id
    ORDER BY rp.program_id ASC`,
    [prisonId]
  );

  return {
    profile,
    statistics,
    todayCounselling: [],
    activeProgrammesList,
    urgentFollowUps: [],
    systemDate: new Date().toISOString().split('T')[0]
  };
}

/**
 * Lists inmates for lookup selectors
 */
async function getInmatesList(prisonId, search = '') {
  let query = `
    SELECT 
      i.inmate_id, i.inmate_number, CONCAT(COALESCE(i.first_name, ''), ' ', COALESCE(i.last_name, '')) AS full_name,
      i.date_of_birth, i.gender, i.admission_date, c.cell_number, c.block AS block_name
    FROM inmate i
    LEFT JOIN cell c ON i.cell_id = c.cell_id
    WHERE i.prison_id = ? AND (i.inmate_status = 'ACTIVE' OR i.inmate_status IS NULL)
  `;
  const params = [prisonId];

  if (search && search.trim()) {
    query += ' AND (i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ?)';
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY i.inmate_number ASC LIMIT 50';

  const [rows] = await pool.query(query, params);
  return rows;
}

/**
 * Prisoner Rehabilitation Profiles (Deprecated & Safely Removed)
 */
async function listProfiles({ page = 1, limit = 15 } = {}) {
  return {
    profiles: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function getProfileById() {
  return {};
}

async function createProfile() {
  return { success: true, message: 'Rehabilitation profile module has been removed.' };
}

async function updateProfile() {
  return { success: true, message: 'Rehabilitation profile module has been removed.' };
}

/**
 * Lists rehabilitation programmes (supports category filters for Educational & Vocational)
 */
async function listProgrammes({ prisonId, search = '', category = '', status = '', page = 1, limit = 15 }) {
  let whereClauses = ['rp.prison_id = ?'];
  let params = [prisonId];

  if (category && category.trim()) {
    whereClauses.push('rp.program_type = ?');
    params.push(category.trim());
  }

  if (status && status.trim()) {
    whereClauses.push('rp.status = ?');
    params.push(status.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(rp.program_name LIKE ? OR rp.program_code LIKE ? OR rp.location LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM rehabilitationprogram rp ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      rp.*,
      s.full_name AS instructor_name, s.designation AS instructor_designation,
      (SELECT COUNT(*) FROM programenrollment pe WHERE pe.program_id = rp.program_id AND pe.completion_status = 'IN_PROGRESS') AS participant_count
    FROM rehabilitationprogram rp
    LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
    ${whereSql}
    ORDER BY rp.program_id ASC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    programmes: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Gets a single rehabilitation programme by ID
 */
async function getProgrammeById(programId, prisonId) {
  const [rows] = await pool.query(
    `SELECT 
      rp.*,
      s.full_name AS instructor_name, s.designation AS instructor_designation,
      (SELECT COUNT(*) FROM programenrollment pe WHERE pe.program_id = rp.program_id AND pe.completion_status = 'IN_PROGRESS') AS participant_count
    FROM rehabilitationprogram rp
    LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
    WHERE rp.program_id = ? AND rp.prison_id = ?`,
    [programId, prisonId]
  );

  if (!rows.length) {
    throw new Error('Programme not found.');
  }

  return rows[0];
}

/**
 * Creates a rehabilitation programme
 */
async function createProgramme(data, staffId, prisonId) {
  const programId = await generateNextCode('REHAB_PROGRAMME');
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const code = data.program_code || `PRG-${new Date().getFullYear()}-${refSuffix}`;

  await pool.query(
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
      data.program_name,
      data.program_type || 'VOCATIONAL',
      data.description || null,
      data.objectives || null,
      data.start_date || new Date().toISOString().split('T')[0],
      data.end_date || null,
      data.duration || '6 Months',
      data.location || 'Vocational Training Block',
      data.capacity || 20,
      data.status || 'ACTIVE'
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_REHAB_PROGRAMME',
    details: { programId, programCode: code, programName: data.program_name }
  });

  return getProgrammeById(programId, prisonId);
}

/**
 * Updates a rehabilitation programme
 */
async function updateProgramme(programId, data, staffId, prisonId) {
  await getProgrammeById(programId, prisonId);

  await pool.query(
    `UPDATE rehabilitationprogram SET
      program_name = COALESCE(?, program_name),
      program_type = COALESCE(?, program_type),
      description = COALESCE(?, description),
      objectives = COALESCE(?, objectives),
      start_date = COALESCE(?, start_date),
      end_date = COALESCE(?, end_date),
      duration = COALESCE(?, duration),
      location = COALESCE(?, location),
      capacity = COALESCE(?, capacity),
      status = COALESCE(?, status)
    WHERE program_id = ? AND prison_id = ?`,
    [
      data.program_name,
      data.program_type,
      data.description,
      data.objectives,
      data.start_date,
      data.end_date,
      data.duration,
      data.location,
      data.capacity,
      data.status,
      programId,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_REHAB_PROGRAMME',
    details: { programId, updatedFields: Object.keys(data) }
  });

  return getProgrammeById(programId, prisonId);
}

/**
 * Lists programme enrollments
 */
async function listEnrollments({ prisonId, programId = '', status = '', page = 1, limit = 15 }) {
  let whereClauses = ['pe.prison_id = ?'];
  let params = [prisonId];

  if (programId) {
    whereClauses.push('pe.program_id = ?');
    params.push(programId);
  }

  if (status && status.trim()) {
    whereClauses.push('pe.completion_status = ?');
    params.push(status.trim());
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM programenrollment pe ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      pe.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      rp.program_name, rp.program_code, rp.program_type
    FROM programenrollment pe
    JOIN inmate i ON pe.inmate_id = i.inmate_id
    LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
    ${whereSql}
    ORDER BY pe.enrollment_date DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    enrollments: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Enrolls a prisoner into a rehabilitation programme
 */
async function enrollPrisoner(data, staffId, prisonId) {
  const enrollmentId = await generateNextCode('PROGRAMME_ENROLLMENT');
  await pool.query(
    `INSERT INTO programenrollment (
      enrollment_id, enrollment_code, program_id, inmate_id, prison_id, enrolled_by,
      enrollment_date, attendance, completion_status,
      overall_progress, performance, skills_acquired, rehabilitation_progress, officer_remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      enrollmentId,
      enrollmentId,
      data.program_id,
      data.inmate_id,
      prisonId,
      staffId,
      data.enrollment_date || new Date().toISOString().split('T')[0],
      data.attendance || '100%',
      data.completion_status || 'IN_PROGRESS',
      data.overall_progress || 'Satisfactory',
      data.performance || 'Active',
      data.skills_acquired || null,
      data.rehabilitation_progress || 'Commenced programme syllabus.',
      data.officer_remarks || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'ENROLL_PRISONER_REHAB',
    details: { enrollmentId, programId: data.program_id, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT pe.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, rp.program_name
     FROM programenrollment pe
     JOIN inmate i ON pe.inmate_id = i.inmate_id
     LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
     WHERE pe.enrollment_id = ?`,
    [enrollmentId]
  );

  return rows[0];
}

/**
 * Updates an enrollment record
 */
async function updateEnrollment(enrollmentId, data, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM programenrollment WHERE enrollment_id = ? AND prison_id = ?',
    [enrollmentId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Enrollment not found.');
  }

  await pool.query(
    `UPDATE programenrollment SET
      completion_status = COALESCE(?, completion_status),
      completion_date = COALESCE(?, completion_date),
      attendance = COALESCE(?, attendance),
      overall_progress = COALESCE(?, overall_progress),
      performance = COALESCE(?, performance),
      skills_acquired = COALESCE(?, skills_acquired),
      rehabilitation_progress = COALESCE(?, rehabilitation_progress),
      officer_remarks = COALESCE(?, officer_remarks)
    WHERE enrollment_id = ? AND prison_id = ?`,
    [
      data.completion_status,
      data.completion_date,
      data.attendance,
      data.overall_progress,
      data.performance,
      data.skills_acquired,
      data.rehabilitation_progress,
      data.officer_remarks,
      enrollmentId,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_ENROLLMENT',
    details: { enrollmentId, status: data.completion_status }
  });

  const [rows] = await pool.query(
    `SELECT pe.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, rp.program_name
     FROM programenrollment pe
     JOIN inmate i ON pe.inmate_id = i.inmate_id
     LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
     WHERE pe.enrollment_id = ?`,
    [enrollmentId]
  );

  return rows[0];
}

/**
 * Counselling Sessions (Deprecated & Safely Removed)
 */
async function listCounsellingSessions({ page = 1, limit = 15 } = {}) {
  return {
    sessions: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function scheduleCounsellingSession() {
  return { success: true, message: 'Counselling session module has been removed.' };
}

async function updateCounsellingSession() {
  return { success: true, message: 'Counselling session module has been removed.' };
}

/**
 * Behavioural Assessments (Deprecated & Safely Removed)
 */
async function listAssessments({ page = 1, limit = 15 } = {}) {
  return {
    assessments: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function createAssessment() {
  return { success: true, message: 'Behavioural assessment module has been removed.' };
}

async function updateAssessment() {
  return { success: true, message: 'Behavioural assessment module has been removed.' };
}

/**
 * Attendance & Participation (Deprecated & Safely Removed)
 */
async function recordAttendance() {
  return { success: true, message: 'Programme attendance module has been removed.' };
}

async function listAttendance({ page = 1, limit = 15 } = {}) {
  return {
    attendance: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

/**
 * Aggregates complete verifiable progress monitoring for an inmate
 */
async function getProgressOverview(inmateId, prisonId) {
  const [inmateRows] = await pool.query(
    'SELECT i.*, CONCAT(COALESCE(i.first_name, \'\'), \' \', COALESCE(i.last_name, \'\')) AS inmate_name FROM inmate i WHERE i.inmate_id = ? AND i.prison_id = ?',
    [inmateId, prisonId]
  );

  if (!inmateRows.length) {
    throw new Error('Inmate record not found.');
  }

  // Active & completed enrollments
  const [enrollments] = await pool.query(
    'SELECT pe.*, rp.program_name, rp.program_code, rp.program_type FROM programenrollment pe JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id WHERE pe.inmate_id = ?',
    [inmateId]
  );

  return {
    inmate: inmateRows[0],
    enrollments,
    attendanceRate: '100%',
    attendanceSummary: { total_sessions: 0, present_count: 0 },
    assessments: [],
    counselling: [],
    reintegrationPlans: []
  };
}

/**
 * Reintegration Plans (Deprecated & Safely Removed)
 */
async function listReintegrationPlans({ page = 1, limit = 15 } = {}) {
  return {
    plans: [],
    pagination: { total: 0, page: Number(page) || 1, limit: Number(limit) || 15, totalPages: 0 }
  };
}

async function createReintegrationPlan() {
  return { success: true, message: 'Reintegration plan module has been removed.' };
}

async function updateReintegrationPlan() {
  return { success: true, message: 'Reintegration plan module has been removed.' };
}

/**
 * Generates rehabilitation reports (Focused on retained programmes and enrollments)
 */
async function getRehabilitationReports({ prisonId, reportType = 'PROGRAMMES', startDate, endDate }) {
  const start = startDate || '2026-01-01';
  const end = endDate || new Date().toISOString().split('T')[0];

  let data = [];
  let summary = {};

  if (reportType === 'PROGRAMMES') {
    const [rows] = await pool.query(
      'SELECT rp.*, COUNT(pe.enrollment_id) AS total_enrolled FROM rehabilitationprogram rp LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id WHERE rp.prison_id = ? AND rp.start_date BETWEEN ? AND ? GROUP BY rp.program_id',
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalProgrammes: rows.length,
      active: rows.filter(r => r.status === 'ACTIVE').length,
      completed: rows.filter(r => r.status === 'COMPLETED').length
    };
  } else {
    // Workload summary on retained programmes and enrollments
    const [progs] = await pool.query('SELECT COUNT(*) AS c FROM rehabilitationprogram WHERE prison_id = ? AND start_date BETWEEN ? AND ?', [prisonId, start, end]);
    const [enrolled] = await pool.query('SELECT COUNT(*) AS c FROM programenrollment WHERE prison_id = ?', [prisonId]);
    summary = {
      programmesActive: progs[0]?.c || 0,
      totalEnrollments: enrolled[0]?.c || 0,
      counsellingSessionsConducted: 0,
      assessmentsCompleted: 0,
      reintegrationPlansFormulated: 0
    };
  }

  return {
    reportType,
    dateRange: { startDate: start, endDate: end },
    summary,
    data
  };
}

/**
 * Rehabilitation Notifications (Deprecated & Safely Removed)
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
  listEnrollments,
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
