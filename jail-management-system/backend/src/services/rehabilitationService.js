'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');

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

  // 1. Total Prisoners Under Rehabilitation (distinct inmates in profiles or enrollments)
  const [inmateRows] = await pool.query(
    `SELECT COUNT(DISTINCT inmate_id) AS count FROM (
      SELECT inmate_id FROM rehab_profile WHERE prison_id = ?
      UNION
      SELECT inmate_id FROM programenrollment WHERE prison_id = ?
    ) AS combined`,
    [prisonId, prisonId]
  );

  // 2. Active Rehabilitation Programmes
  const [progRows] = await pool.query(
    'SELECT COUNT(*) AS count FROM rehabilitationprogram WHERE prison_id = ? AND status = "ACTIVE"',
    [prisonId]
  );

  // 3. Counselling Sessions Today
  const [counselRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM rehab_counselling_session 
     WHERE prison_id = ? AND session_date = CURDATE() AND status != 'CANCELLED'`,
    [prisonId]
  );

  // 4. Pending Behavioural Assessments
  const [assessRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM rehab_behavioural_assessment 
     WHERE prison_id = ? AND (status = 'PENDING_REVIEW' OR (follow_up_date IS NOT NULL AND follow_up_date <= CURDATE()))`,
    [prisonId]
  );

  // 5. Programme Participants (Active enrolled inmates)
  const [partRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM programenrollment 
     WHERE prison_id = ? AND completion_status = 'IN_PROGRESS'`,
    [prisonId]
  );

  // 6. Training Sessions Scheduled / Conducted Today
  const [trainRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM rehab_programme_attendance 
     WHERE prison_id = ? AND session_date = CURDATE()`,
    [prisonId]
  );

  // 7. Prisoners Requiring Follow-up (Overdue reviews or needs attention)
  const [followRows] = await pool.query(
    `SELECT COUNT(DISTINCT inmate_id) AS count FROM (
      SELECT inmate_id FROM rehab_counselling_session WHERE prison_id = ? AND follow_up_date <= CURDATE()
      UNION
      SELECT inmate_id FROM rehab_profile WHERE prison_id = ? AND progress_status = 'NEEDS_ATTENTION'
    ) AS urgent`,
    [prisonId, prisonId]
  );

  // 8. Reintegration Plans in Progress
  const [reintRows] = await pool.query(
    'SELECT COUNT(*) AS count FROM rehab_reintegration_plan WHERE prison_id = ? AND status = "ACTIVE"',
    [prisonId]
  );

  return {
    totalUnderRehabilitation: Number(inmateRows[0]?.count) || 0,
    activeProgrammes: Number(progRows[0]?.count) || 0,
    counsellingToday: Number(counselRows[0]?.count) || 0,
    pendingAssessments: Number(assessRows[0]?.count) || 0,
    programmeParticipants: Number(partRows[0]?.count) || 0,
    trainingSessionsScheduled: Number(trainRows[0]?.count) || 0,
    requiringFollowUp: Number(followRows[0]?.count) || 0,
    reintegrationPlansInProgress: Number(reintRows[0]?.count) || 0
  };
}

/**
 * Returns comprehensive overview for the Rehabilitation Officer Dashboard
 */
async function getRehabilitationOverview(staffId) {
  const profile = await getRehabilitationOfficerProfile(staffId);
  const statistics = await getRehabilitationStatistics(staffId);
  const prisonId = profile.prison_id;

  // Today's scheduled counselling sessions
  const [todayCounselling] = await pool.query(
    `SELECT 
      c.session_id, c.session_reference, c.session_date, c.session_time,
      c.session_type, c.status, c.session_summary,
      i.inmate_id, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
    FROM rehab_counselling_session c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    WHERE c.prison_id = ? AND c.session_date = CURDATE()
    ORDER BY c.session_time ASC`,
    [prisonId]
  );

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

  // Urgent Inmate Reviews (overdue assessments or counselling follow-ups)
  const [urgentFollowUps] = await pool.query(
    `SELECT 
      c.session_reference, c.session_type, c.follow_up_date,
      i.inmate_id, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
    FROM rehab_counselling_session c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    WHERE c.prison_id = ? AND c.follow_up_date <= CURDATE()
    ORDER BY c.follow_up_date ASC
    LIMIT 5`,
    [prisonId]
  );

  return {
    profile,
    statistics,
    todayCounselling,
    activeProgrammesList,
    urgentFollowUps,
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
 * Prisoner Rehabilitation Profiles List
 */
async function listProfiles({ prisonId, search = '', riskLevel = '', progressStatus = '', page = 1, limit = 15 }) {
  let whereClauses = ['rp.prison_id = ?'];
  let params = [prisonId];

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR rp.profile_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  if (riskLevel && riskLevel.trim()) {
    whereClauses.push('rp.risk_level = ?');
    params.push(riskLevel.trim());
  }

  if (progressStatus && progressStatus.trim()) {
    whereClauses.push('rp.progress_status = ?');
    params.push(progressStatus.trim());
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM rehab_profile rp
     JOIN inmate i ON rp.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      rp.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS officer_name, s.designation AS officer_designation
    FROM rehab_profile rp
    JOIN inmate i ON rp.inmate_id = i.inmate_id
    LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
    ${whereSql}
    ORDER BY rp.updated_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    profiles: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Gets a single rehabilitation profile by ID
 */
async function getProfileById(profileId, prisonId) {
  const [rows] = await pool.query(
    `SELECT 
      rp.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS officer_name, s.designation AS officer_designation
    FROM rehab_profile rp
    JOIN inmate i ON rp.inmate_id = i.inmate_id
    LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
    WHERE rp.profile_id = ? AND rp.prison_id = ?`,
    [profileId, prisonId]
  );

  if (!rows.length) {
    throw new Error('Rehabilitation profile not found.');
  }

  return rows[0];
}

/**
 * Creates a prisoner rehabilitation profile
 */
async function createProfile(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `REH-PRF-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO rehab_profile (
      profile_reference, inmate_id, prison_id, assigned_officer_id,
      risk_level, assessment_status, progress_status,
      personal_development_goals, education_interests, vocational_interests, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.risk_level || 'LOW',
      data.assessment_status || 'PENDING',
      data.progress_status || 'SATISFACTORY',
      data.personal_development_goals || null,
      data.education_interests || null,
      data.vocational_interests || null,
      data.notes || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_REHAB_PROFILE',
    details: { profileReference: ref, inmateId: data.inmate_id }
  });

  return getProfileById(res.insertId, prisonId);
}

/**
 * Updates an existing rehabilitation profile
 */
async function updateProfile(profileId, data, staffId, prisonId) {
  await getProfileById(profileId, prisonId);

  await pool.query(
    `UPDATE rehab_profile SET
      risk_level = COALESCE(?, risk_level),
      assessment_status = COALESCE(?, assessment_status),
      progress_status = COALESCE(?, progress_status),
      personal_development_goals = COALESCE(?, personal_development_goals),
      education_interests = COALESCE(?, education_interests),
      vocational_interests = COALESCE(?, vocational_interests),
      notes = COALESCE(?, notes),
      assigned_officer_id = COALESCE(?, assigned_officer_id)
    WHERE profile_id = ? AND prison_id = ?`,
    [
      data.risk_level,
      data.assessment_status,
      data.progress_status,
      data.personal_development_goals,
      data.education_interests,
      data.vocational_interests,
      data.notes,
      staffId,
      profileId,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_REHAB_PROFILE',
    details: { profileId, updatedFields: Object.keys(data) }
  });

  return getProfileById(profileId, prisonId);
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
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const code = data.program_code || `PRG-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO rehabilitationprogram (
      program_code, prison_id, assigned_officer_id, program_name,
      program_type, description, objectives, start_date, end_date,
      duration, location, capacity, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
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
    details: { programCode: code, programName: data.program_name }
  });

  return getProgrammeById(res.insertId, prisonId);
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
  const [res] = await pool.query(
    `INSERT INTO programenrollment (
      program_id, inmate_id, prison_id, enrolled_by,
      enrollment_date, attendance, completion_status,
      overall_progress, performance, skills_acquired, rehabilitation_progress, officer_remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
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
    details: { enrollmentId: res.insertId, programId: data.program_id, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT pe.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, rp.program_name
     FROM programenrollment pe
     JOIN inmate i ON pe.inmate_id = i.inmate_id
     LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
     WHERE pe.enrollment_id = ?`,
    [res.insertId]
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
 * Lists counselling sessions
 */
async function listCounsellingSessions({ prisonId, search = '', sessionType = '', status = '', page = 1, limit = 15 }) {
  let whereClauses = ['c.prison_id = ?'];
  let params = [prisonId];

  if (sessionType && sessionType.trim()) {
    whereClauses.push('c.session_type = ?');
    params.push(sessionType.trim());
  }

  if (status && status.trim()) {
    whereClauses.push('c.status = ?');
    params.push(status.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR c.session_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM rehab_counselling_session c
     JOIN inmate i ON c.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      c.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS officer_name, s.designation AS officer_designation
    FROM rehab_counselling_session c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    JOIN staff s ON c.officer_id = s.staff_id
    ${whereSql}
    ORDER BY c.session_date DESC, c.session_time ASC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    sessions: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Schedules a counselling session
 */
async function scheduleCounsellingSession(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `CNS-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO rehab_counselling_session (
      session_reference, inmate_id, prison_id, officer_id,
      session_type, session_date, session_time, status,
      session_summary, confidential_notes, follow_up_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.session_type || 'INDIVIDUAL',
      data.session_date || new Date().toISOString().split('T')[0],
      data.session_time || '10:00:00',
      'SCHEDULED',
      data.session_summary || 'Scheduled counselling session.',
      data.confidential_notes || null,
      data.follow_up_date || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'SCHEDULE_COUNSELLING_SESSION',
    details: { sessionReference: ref, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT c.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM rehab_counselling_session c
     JOIN inmate i ON c.inmate_id = i.inmate_id
     WHERE c.session_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates counselling session status or confidential notes
 */
async function updateCounsellingSession(sessionId, data, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM rehab_counselling_session WHERE session_id = ? AND prison_id = ?',
    [sessionId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Counselling session not found.');
  }

  await pool.query(
    `UPDATE rehab_counselling_session SET
      status = COALESCE(?, status),
      cancellation_reason = COALESCE(?, cancellation_reason),
      session_summary = COALESCE(?, session_summary),
      confidential_notes = COALESCE(?, confidential_notes),
      follow_up_date = COALESCE(?, follow_up_date),
      session_date = COALESCE(?, session_date),
      session_time = COALESCE(?, session_time)
     WHERE session_id = ? AND prison_id = ?`,
    [
      data.status,
      data.cancellation_reason,
      data.session_summary,
      data.confidential_notes,
      data.follow_up_date,
      data.session_date,
      data.session_time,
      sessionId,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_COUNSELLING_SESSION',
    details: { sessionId, status: data.status }
  });

  const [rows] = await pool.query(
    `SELECT c.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM rehab_counselling_session c
     JOIN inmate i ON c.inmate_id = i.inmate_id
     WHERE c.session_id = ?`,
    [sessionId]
  );

  return rows[0];
}

/**
 * Lists behavioural assessments
 */
async function listAssessments({ prisonId, search = '', category = '', status = '', page = 1, limit = 15 }) {
  let whereClauses = ['ba.prison_id = ?'];
  let params = [prisonId];

  if (category && category.trim()) {
    whereClauses.push('ba.category = ?');
    params.push(category.trim());
  }

  if (status && status.trim()) {
    whereClauses.push('ba.status = ?');
    params.push(status.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR ba.assessment_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM rehab_behavioural_assessment ba
     JOIN inmate i ON ba.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      ba.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS assessor_name, s.designation AS assessor_designation
    FROM rehab_behavioural_assessment ba
    JOIN inmate i ON ba.inmate_id = i.inmate_id
    JOIN staff s ON ba.assessed_by = s.staff_id
    ${whereSql}
    ORDER BY ba.assessment_date DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    assessments: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Creates a behavioural assessment
 */
async function createAssessment(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `BEH-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO rehab_behavioural_assessment (
      assessment_reference, inmate_id, prison_id, assessed_by,
      assessment_date, category, behavioural_observations,
      assessment_summary, development_needs, recommended_programmes,
      follow_up_date, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.assessment_date || new Date().toISOString().split('T')[0],
      data.category || 'GENERAL_CONDUCT',
      data.behavioural_observations,
      data.assessment_summary,
      data.development_needs || null,
      data.recommended_programmes || null,
      data.follow_up_date || null,
      data.status || 'COMPLETED'
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_BEHAVIOURAL_ASSESSMENT',
    details: { assessmentReference: ref, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT ba.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM rehab_behavioural_assessment ba
     JOIN inmate i ON ba.inmate_id = i.inmate_id
     WHERE ba.assessment_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates a behavioural assessment
 */
async function updateAssessment(assessmentId, data, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM rehab_behavioural_assessment WHERE assessment_id = ? AND prison_id = ?',
    [assessmentId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Assessment not found.');
  }

  await pool.query(
    `UPDATE rehab_behavioural_assessment SET
      category = COALESCE(?, category),
      behavioural_observations = COALESCE(?, behavioural_observations),
      assessment_summary = COALESCE(?, assessment_summary),
      development_needs = COALESCE(?, development_needs),
      recommended_programmes = COALESCE(?, recommended_programmes),
      follow_up_date = COALESCE(?, follow_up_date),
      status = COALESCE(?, status)
    WHERE assessment_id = ? AND prison_id = ?`,
    [
      data.category,
      data.behavioural_observations,
      data.assessment_summary,
      data.development_needs,
      data.recommended_programmes,
      data.follow_up_date,
      data.status,
      assessmentId,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_BEHAVIOURAL_ASSESSMENT',
    details: { assessmentId, status: data.status }
  });

  const [rows] = await pool.query(
    `SELECT ba.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM rehab_behavioural_assessment ba
     JOIN inmate i ON ba.inmate_id = i.inmate_id
     WHERE ba.assessment_id = ?`,
    [assessmentId]
  );

  return rows[0];
}

/**
 * Records programme attendance
 */
async function recordAttendance(data, staffId, prisonId) {
  const [res] = await pool.query(
    `INSERT INTO rehab_programme_attendance (
      program_id, inmate_id, prison_id, recorded_by, session_date, status, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE status = VALUES(status), remarks = VALUES(remarks), recorded_by = VALUES(recorded_by)`,
    [
      data.program_id,
      data.inmate_id,
      prisonId,
      staffId,
      data.session_date || new Date().toISOString().split('T')[0],
      data.status || 'PRESENT',
      data.remarks || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'RECORD_PROGRAMME_ATTENDANCE',
    details: { programId: data.program_id, inmateId: data.inmate_id, status: data.status }
  });

  return { success: true, message: 'Attendance recorded successfully.' };
}

/**
 * Lists programme attendance records
 */
async function listAttendance({ prisonId, programId = '', sessionDate = '', status = '', page = 1, limit = 15 }) {
  let whereClauses = ['pa.prison_id = ?'];
  let params = [prisonId];

  if (programId) {
    whereClauses.push('pa.program_id = ?');
    params.push(programId);
  }

  if (sessionDate) {
    whereClauses.push('pa.session_date = ?');
    params.push(sessionDate);
  }

  if (status && status.trim()) {
    whereClauses.push('pa.status = ?');
    params.push(status.trim());
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM rehab_programme_attendance pa ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      pa.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      rp.program_name, rp.program_code,
      s.full_name AS recorded_by_name
    FROM rehab_programme_attendance pa
    JOIN inmate i ON pa.inmate_id = i.inmate_id
    JOIN rehabilitationprogram rp ON pa.program_id = rp.program_id
    LEFT JOIN staff s ON pa.recorded_by = s.staff_id
    ${whereSql}
    ORDER BY pa.session_date DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    attendance: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Aggregates complete verifiable progress monitoring for an inmate
 */
async function getProgressOverview(inmateId, prisonId) {
  const [profile] = await pool.query(
    `SELECT rp.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM inmate i
     LEFT JOIN rehab_profile rp ON i.inmate_id = rp.inmate_id
     WHERE i.inmate_id = ? AND i.prison_id = ?`,
    [inmateId, prisonId]
  );

  if (!profile.length) {
    throw new Error('Inmate record not found.');
  }

  // Active & completed enrollments
  const [enrollments] = await pool.query(
    `SELECT pe.*, rp.program_name, rp.program_code, rp.program_type
     FROM programenrollment pe
     JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
     WHERE pe.inmate_id = ?`,
    [inmateId]
  );

  // Attendance statistics
  const [attendanceStats] = await pool.query(
    `SELECT 
      COUNT(*) AS total_sessions,
      SUM(CASE WHEN status = 'PRESENT' THEN 1 ELSE 0 END) AS present_count,
      SUM(CASE WHEN status = 'ABSENT' THEN 1 ELSE 0 END) AS absent_count,
      SUM(CASE WHEN status = 'EXCUSED' THEN 1 ELSE 0 END) AS excused_count
     FROM rehab_programme_attendance
     WHERE inmate_id = ?`,
    [inmateId]
  );

  // Behavioural assessments
  const [assessments] = await pool.query(
    `SELECT ba.*, s.full_name AS officer_name
     FROM rehab_behavioural_assessment ba
     JOIN staff s ON ba.assessed_by = s.staff_id
     WHERE ba.inmate_id = ? ORDER BY ba.assessment_date DESC`,
    [inmateId]
  );

  // Counselling sessions
  const [counselling] = await pool.query(
    `SELECT c.session_id, c.session_reference, c.session_type, c.session_date, c.status, c.session_summary, s.full_name AS officer_name
     FROM rehab_counselling_session c
     JOIN staff s ON c.officer_id = s.staff_id
     WHERE c.inmate_id = ? ORDER BY c.session_date DESC`,
    [inmateId]
  );

  // Reintegration plan
  const [reintegration] = await pool.query(
    `SELECT r.*, s.full_name AS officer_name
     FROM rehab_reintegration_plan r
     JOIN staff s ON r.assigned_officer_id = s.staff_id
     WHERE r.inmate_id = ? ORDER BY r.created_at DESC`,
    [inmateId]
  );

  const totalSessions = attendanceStats[0].total_sessions || 0;
  const presentCount = attendanceStats[0].present_count || 0;
  const verifiedAttendanceRate = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 100;

  return {
    inmate: profile[0],
    enrollments,
    attendanceRate: `${verifiedAttendanceRate}%`,
    attendanceSummary: attendanceStats[0],
    assessments,
    counselling,
    reintegrationPlans: reintegration
  };
}

/**
 * Lists reintegration plans
 */
async function listReintegrationPlans({ prisonId, search = '', status = '', page = 1, limit = 15 }) {
  let whereClauses = ['rp.prison_id = ?'];
  let params = [prisonId];

  if (status && status.trim()) {
    whereClauses.push('rp.status = ?');
    params.push(status.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR rp.plan_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM rehab_reintegration_plan rp
     JOIN inmate i ON rp.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      rp.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS officer_name, s.designation AS officer_designation
    FROM rehab_reintegration_plan rp
    JOIN inmate i ON rp.inmate_id = i.inmate_id
    JOIN staff s ON rp.assigned_officer_id = s.staff_id
    ${whereSql}
    ORDER BY rp.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    plans: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Creates a reintegration plan
 */
async function createReintegrationPlan(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `REINT-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO rehab_reintegration_plan (
      plan_reference, inmate_id, prison_id, assigned_officer_id,
      plan_date, education_goals, vocational_goals, life_skills_goals,
      family_community_support, employment_preparation, post_release_accommodation,
      follow_up_requirements, review_date, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.plan_date || new Date().toISOString().split('T')[0],
      data.education_goals || null,
      data.vocational_goals || null,
      data.life_skills_goals || null,
      data.family_community_support || null,
      data.employment_preparation || null,
      data.post_release_accommodation || null,
      data.follow_up_requirements || null,
      data.review_date || null,
      data.status || 'ACTIVE'
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_REINTEGRATION_PLAN',
    details: { planReference: ref, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT rp.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM rehab_reintegration_plan rp
     JOIN inmate i ON rp.inmate_id = i.inmate_id
     WHERE rp.plan_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates a reintegration plan
 */
async function updateReintegrationPlan(planId, data, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM rehab_reintegration_plan WHERE plan_id = ? AND prison_id = ?',
    [planId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Reintegration plan not found.');
  }

  await pool.query(
    `UPDATE rehab_reintegration_plan SET
      status = COALESCE(?, status),
      education_goals = COALESCE(?, education_goals),
      vocational_goals = COALESCE(?, vocational_goals),
      life_skills_goals = COALESCE(?, life_skills_goals),
      family_community_support = COALESCE(?, family_community_support),
      employment_preparation = COALESCE(?, employment_preparation),
      post_release_accommodation = COALESCE(?, post_release_accommodation),
      follow_up_requirements = COALESCE(?, follow_up_requirements),
      review_date = COALESCE(?, review_date)
    WHERE plan_id = ? AND prison_id = ?`,
    [
      data.status,
      data.education_goals,
      data.vocational_goals,
      data.life_skills_goals,
      data.family_community_support,
      data.employment_preparation,
      data.post_release_accommodation,
      data.follow_up_requirements,
      data.review_date,
      planId,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_REINTEGRATION_PLAN',
    details: { planId, status: data.status }
  });

  const [rows] = await pool.query(
    `SELECT rp.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM rehab_reintegration_plan rp
     JOIN inmate i ON rp.inmate_id = i.inmate_id
     WHERE rp.plan_id = ?`,
    [planId]
  );

  return rows[0];
}

/**
 * Generates rehabilitation reports
 */
async function getRehabilitationReports({ prisonId, reportType = 'PROGRAMMES', startDate, endDate }) {
  const start = startDate || '2026-01-01';
  const end = endDate || new Date().toISOString().split('T')[0];

  let data = [];
  let summary = {};

  if (reportType === 'PROGRAMMES') {
    const [rows] = await pool.query(
      `SELECT rp.*, COUNT(pe.enrollment_id) AS total_enrolled
       FROM rehabilitationprogram rp
       LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
       WHERE rp.prison_id = ? AND rp.start_date BETWEEN ? AND ?
       GROUP BY rp.program_id`,
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalProgrammes: rows.length,
      active: rows.filter(r => r.status === 'ACTIVE').length,
      completed: rows.filter(r => r.status === 'COMPLETED').length
    };
  } else if (reportType === 'COUNSELLING') {
    const [rows] = await pool.query(
      `SELECT c.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS officer_name
       FROM rehab_counselling_session c
       JOIN inmate i ON c.inmate_id = i.inmate_id
       JOIN staff s ON c.officer_id = s.staff_id
       WHERE c.prison_id = ? AND c.session_date BETWEEN ? AND ?
       ORDER BY c.session_date DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalSessions: rows.length,
      completed: rows.filter(r => r.status === 'COMPLETED').length,
      scheduled: rows.filter(r => r.status === 'SCHEDULED').length
    };
  } else if (reportType === 'ASSESSMENTS') {
    const [rows] = await pool.query(
      `SELECT ba.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS assessor_name
       FROM rehab_behavioural_assessment ba
       JOIN inmate i ON ba.inmate_id = i.inmate_id
       JOIN staff s ON ba.assessed_by = s.staff_id
       WHERE ba.prison_id = ? AND ba.assessment_date BETWEEN ? AND ?
       ORDER BY ba.assessment_date DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = { totalAssessments: rows.length };
  } else if (reportType === 'REINTEGRATION') {
    const [rows] = await pool.query(
      `SELECT rp.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS officer_name
       FROM rehab_reintegration_plan rp
       JOIN inmate i ON rp.inmate_id = i.inmate_id
       JOIN staff s ON rp.assigned_officer_id = s.staff_id
       WHERE rp.prison_id = ? AND rp.plan_date BETWEEN ? AND ?
       ORDER BY rp.plan_date DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalPlans: rows.length,
      active: rows.filter(r => r.status === 'ACTIVE').length,
      underReview: rows.filter(r => r.status === 'UNDER_REVIEW').length
    };
  } else {
    // Workload summary
    const [progs] = await pool.query('SELECT COUNT(*) AS c FROM rehabilitationprogram WHERE prison_id = ? AND start_date BETWEEN ? AND ?', [prisonId, start, end]);
    const [counsels] = await pool.query('SELECT COUNT(*) AS c FROM rehab_counselling_session WHERE prison_id = ? AND session_date BETWEEN ? AND ?', [prisonId, start, end]);
    const [assess] = await pool.query('SELECT COUNT(*) AS c FROM rehab_behavioural_assessment WHERE prison_id = ? AND assessment_date BETWEEN ? AND ?', [prisonId, start, end]);
    const [reints] = await pool.query('SELECT COUNT(*) AS c FROM rehab_reintegration_plan WHERE prison_id = ? AND plan_date BETWEEN ? AND ?', [prisonId, start, end]);
    summary = {
      programmesActive: progs[0].c,
      counsellingSessionsConducted: counsels[0].c,
      assessmentsCompleted: assess[0].c,
      reintegrationPlansFormulated: reints[0].c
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
 * Retrieves notifications for Rehabilitation Officer
 */
async function getNotifications(staffId, prisonId) {
  const [rows] = await pool.query(
    `SELECT * FROM rehab_notifications 
     WHERE prison_id = ? AND (staff_id = ? OR staff_id IS NULL)
     ORDER BY created_at DESC LIMIT 30`,
    [prisonId, staffId]
  );
  const unreadCount = rows.filter(n => !n.is_read).length;
  return { notifications: rows, unreadCount };
}

/**
 * Marks a notification as read
 */
async function markNotificationRead(notificationId, staffId) {
  await pool.query(
    'UPDATE rehab_notifications SET is_read = 1 WHERE notification_id = ?',
    [notificationId]
  );
  return { success: true };
}

/**
 * Marks all notifications as read
 */
async function markAllNotificationsRead(staffId, prisonId) {
  await pool.query(
    'UPDATE rehab_notifications SET is_read = 1 WHERE prison_id = ? AND (staff_id = ? OR staff_id IS NULL)',
    [prisonId, staffId]
  );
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
