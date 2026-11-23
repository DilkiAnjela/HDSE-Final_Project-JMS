'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');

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

  // 3. Medical Appointments Today
  const [appTodayRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM medical_appointment 
     WHERE prison_id = ? AND appointment_date = CURDATE() AND status != 'CANCELLED'`,
    [prisonId]
  );

  // 4. Pending Medical Assessments
  const [pendAssessRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM medical_assessment 
     WHERE prison_id = ? AND (next_review_date IS NOT NULL AND next_review_date <= CURDATE())`,
    [prisonId]
  );

  // 5. Active Treatment Cases
  const [treatRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM medical_treatment 
     WHERE prison_id = ? AND status = 'IN_PROGRESS'`,
    [prisonId]
  );

  // 6. Medication Requests or Reviews Pending
  const [medRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM medical_medication 
     WHERE prison_id = ? AND status = 'ACTIVE' AND (review_date IS NULL OR review_date <= CURDATE())`,
    [prisonId]
  );

  // 7. Emergency Cases (Reported, Under Treatment, or Monitoring)
  const [emergRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM medical_emergency 
     WHERE prison_id = ? AND status IN ('REPORTED', 'UNDER_TREATMENT', 'MONITORING')`,
    [prisonId]
  );

  // 8. Hospital Referrals Pending
  const [refRows] = await pool.query(
    `SELECT COUNT(*) AS count FROM medical_referral 
     WHERE prison_id = ? AND status = 'PENDING'`,
    [prisonId]
  );

  return {
    totalMedicalRecords: Number(recRows[0].count) || 0,
    requiringAttention: Number(attnRows[0].count) || 0,
    appointmentsToday: Number(appTodayRows[0].count) || 0,
    pendingAssessments: Number(pendAssessRows[0].count) || 0,
    activeTreatments: Number(treatRows[0].count) || 0,
    pendingMedications: Number(medRows[0].count) || 0,
    emergencyCases: Number(emergRows[0].count) || 0,
    pendingReferrals: Number(refRows[0].count) || 0
  };
}

/**
 * Returns comprehensive overview for the Medical Officer Dashboard
 */
async function getMedicalOverview(staffId) {
  const profile = await getMedicalOfficerProfile(staffId);
  const statistics = await getMedicalStatistics(staffId);
  const prisonId = profile.prison_id;

  // Today's scheduled appointments
  const [todayAppointments] = await pool.query(
    `SELECT 
      a.appointment_id, a.appointment_reference, a.appointment_date, a.appointment_time,
      a.appointment_type, a.status, a.notes,
      i.inmate_id, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
    FROM medical_appointment a
    JOIN inmate i ON a.inmate_id = i.inmate_id
    WHERE a.prison_id = ? AND a.appointment_date = CURDATE()
    ORDER BY a.appointment_time ASC`,
    [prisonId]
  );

  // Active Emergencies
  const [activeEmergencies] = await pool.query(
    `SELECT 
      e.emergency_id, e.emergency_reference, e.location, e.reported_at,
      e.emergency_category, e.priority, e.status, e.initial_assessment,
      i.inmate_id, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
    FROM medical_emergency e
    JOIN inmate i ON e.inmate_id = i.inmate_id
    WHERE e.prison_id = ? AND e.status IN ('REPORTED', 'UNDER_TREATMENT', 'MONITORING')
    ORDER BY e.priority = 'CRITICAL' DESC, e.reported_at DESC
    LIMIT 5`,
    [prisonId]
  );

  // Urgent Clinical Reviews (Medications or Assessments due)
  const [urgentReviews] = await pool.query(
    `SELECT 
      m.medication_id, m.medication_reference, m.medication_name, m.dosage, m.frequency,
      m.review_date, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
    FROM medical_medication m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    WHERE m.prison_id = ? AND m.status = 'ACTIVE' AND m.review_date <= CURDATE()
    ORDER BY m.review_date ASC
    LIMIT 5`,
    [prisonId]
  );

  return {
    profile,
    statistics,
    todayAppointments,
    activeEmergencies,
    urgentReviews,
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
  const refSuffix = Math.floor(1000 + Math.random() * 9000);
  const recordReference = data.record_reference || `MED-REC-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO medicalrecord (
      record_reference, inmate_id, prison_id, assigned_medical_officer_id,
      blood_group, allergies, medical_conditions, medical_history, current_medications,
      diagnosis, checkup_details, treatment_details, medical_notes, status,
      last_checkup_date, next_checkup_date, record_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
    [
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
    resourceId: res.insertId,
    details: { recordReference, inmateId: data.inmate_id }
  });

  return getMedicalRecordById(res.insertId, prisonId);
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
 * Lists health assessments
 */
async function listAssessments({ prisonId, search = '', page = 1, limit = 15 }) {
  let whereClauses = ['a.prison_id = ?'];
  let params = [prisonId];

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR a.assessment_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM medical_assessment a
     JOIN inmate i ON a.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      a.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS assessor_name, s.designation AS assessor_designation
    FROM medical_assessment a
    JOIN inmate i ON a.inmate_id = i.inmate_id
    JOIN staff s ON a.assessed_by = s.staff_id
    ${whereSql}
    ORDER BY a.assessment_date DESC, a.created_at DESC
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
 * Creates a health assessment
 */
async function createAssessment(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `ASSESS-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO medical_assessment (
      assessment_reference, inmate_id, prison_id, assessed_by,
      assessment_date, general_observations, clinical_history, examination_findings,
      assessment_summary, recommended_followup, next_review_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.assessment_date || new Date().toISOString().split('T')[0],
      data.general_observations || null,
      data.clinical_history || null,
      data.examination_findings || null,
      data.assessment_summary,
      data.recommended_followup || null,
      data.next_review_date || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_HEALTH_ASSESSMENT',
    resource: 'medical_assessment',
    resourceId: res.insertId,
    details: { assessmentReference: ref, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT a.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_assessment a
     JOIN inmate i ON a.inmate_id = i.inmate_id
     WHERE a.assessment_id = ?`,
    [res.insertId]
  );

  return rows[0];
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

  // Assessments
  const [assessments] = await pool.query(
    `SELECT a.*, s.full_name AS officer_name, s.designation 
     FROM medical_assessment a
     JOIN staff s ON a.assessed_by = s.staff_id
     WHERE a.inmate_id = ? ORDER BY a.assessment_date DESC`,
    [inmateId]
  );

  // Treatments
  const [treatments] = await pool.query(
    `SELECT t.*, s.full_name AS officer_name, s.designation 
     FROM medical_treatment t
     JOIN staff s ON t.medical_officer_id = s.staff_id
     WHERE t.inmate_id = ? ORDER BY t.start_date DESC`,
    [inmateId]
  );

  // Medications
  const [medications] = await pool.query(
    `SELECT m.*, s.full_name AS officer_name, s.designation 
     FROM medical_medication m
     JOIN staff s ON m.prescribed_by = s.staff_id
     WHERE m.inmate_id = ? ORDER BY m.start_date DESC`,
    [inmateId]
  );

  // Appointments
  const [appointments] = await pool.query(
    `SELECT a.*, s.full_name AS officer_name 
     FROM medical_appointment a
     JOIN staff s ON a.medical_officer_id = s.staff_id
     WHERE a.inmate_id = ? ORDER BY a.appointment_date DESC`,
    [inmateId]
  );

  // Emergencies
  const [emergencies] = await pool.query(
    `SELECT e.*, s.full_name AS officer_name 
     FROM medical_emergency e
     LEFT JOIN staff s ON e.assigned_officer_id = s.staff_id
     WHERE e.inmate_id = ? ORDER BY e.reported_at DESC`,
    [inmateId]
  );

  // Referrals
  const [referrals] = await pool.query(
    `SELECT r.*, s.full_name AS officer_name 
     FROM medical_referral r
     JOIN staff s ON r.referred_by = s.staff_id
     WHERE r.inmate_id = ? ORDER BY r.referral_date DESC`,
    [inmateId]
  );

  return {
    inmate: master[0],
    assessments,
    treatments,
    medications,
    appointments,
    emergencies,
    referrals
  };
}

/**
 * Lists medical appointments
 */
async function listAppointments({ prisonId, status = '', search = '', date = '', page = 1, limit = 15 }) {
  let whereClauses = ['a.prison_id = ?'];
  let params = [prisonId];

  if (status && status.trim()) {
    whereClauses.push('a.status = ?');
    params.push(status.trim());
  }

  if (date && date.trim()) {
    whereClauses.push('a.appointment_date = ?');
    params.push(date.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR a.appointment_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM medical_appointment a
     JOIN inmate i ON a.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      a.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS officer_name, s.designation AS officer_designation
    FROM medical_appointment a
    JOIN inmate i ON a.inmate_id = i.inmate_id
    JOIN staff s ON a.medical_officer_id = s.staff_id
    ${whereSql}
    ORDER BY a.appointment_date DESC, a.appointment_time ASC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    appointments: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Schedules a new medical appointment
 */
async function scheduleAppointment(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `APP-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO medical_appointment (
      appointment_reference, inmate_id, prison_id, medical_officer_id,
      appointment_date, appointment_time, appointment_type, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.appointment_date,
      data.appointment_time,
      data.appointment_type || 'ROUTINE_CHECKUP',
      'SCHEDULED',
      data.notes || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'SCHEDULE_MEDICAL_APPOINTMENT',
    resource: 'medical_appointment',
    resourceId: res.insertId,
    details: { appointmentReference: ref, inmateId: data.inmate_id, date: data.appointment_date }
  });

  const [rows] = await pool.query(
    `SELECT a.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_appointment a
     JOIN inmate i ON a.inmate_id = i.inmate_id
     WHERE a.appointment_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates an appointment (status, reschedule, cancellation)
 */
async function updateAppointmentStatus(appointmentId, { status, cancellation_reason, notes, appointment_date, appointment_time }, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM medical_appointment WHERE appointment_id = ? AND prison_id = ?',
    [appointmentId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Appointment not found.');
  }

  await pool.query(
    `UPDATE medical_appointment SET
      status = COALESCE(?, status),
      cancellation_reason = COALESCE(?, cancellation_reason),
      notes = COALESCE(?, notes),
      appointment_date = COALESCE(?, appointment_date),
      appointment_time = COALESCE(?, appointment_time)
     WHERE appointment_id = ? AND prison_id = ?`,
    [status, cancellation_reason, notes, appointment_date, appointment_time, appointmentId, prisonId]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_APPOINTMENT_STATUS',
    resource: 'medical_appointment',
    resourceId: appointmentId,
    details: { status, cancellation_reason }
  });

  const [rows] = await pool.query(
    `SELECT a.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_appointment a
     JOIN inmate i ON a.inmate_id = i.inmate_id
     WHERE a.appointment_id = ?`,
    [appointmentId]
  );

  return rows[0];
}

/**
 * Lists medications
 */
async function listMedications({ prisonId, status = '', search = '', page = 1, limit = 15 }) {
  let whereClauses = ['m.prison_id = ?'];
  let params = [prisonId];

  if (status && status.trim()) {
    whereClauses.push('m.status = ?');
    params.push(status.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR m.medication_name LIKE ? OR m.medication_reference LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM medical_medication m
     JOIN inmate i ON m.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      m.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS prescriber_name, s.designation AS prescriber_designation
    FROM medical_medication m
    JOIN inmate i ON m.inmate_id = i.inmate_id
    JOIN staff s ON m.prescribed_by = s.staff_id
    ${whereSql}
    ORDER BY m.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    medications: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Prescribes a medication order
 */
async function prescribeMedication(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `MED-RX-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO medical_medication (
      medication_reference, inmate_id, prison_id, prescribed_by,
      medication_name, dosage, frequency, start_date, end_date,
      status, review_date, remarks, administration_log
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.medication_name,
      data.dosage,
      data.frequency,
      data.start_date || new Date().toISOString().split('T')[0],
      data.end_date || null,
      data.status || 'ACTIVE',
      data.review_date || null,
      data.remarks || null,
      data.administration_log || 'Prescription entered by physician.'
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'PRESCRIBE_MEDICATION',
    resource: 'medical_medication',
    resourceId: res.insertId,
    details: { medicationReference: ref, inmateId: data.inmate_id, medication: data.medication_name }
  });

  const [rows] = await pool.query(
    `SELECT m.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_medication m
     JOIN inmate i ON m.inmate_id = i.inmate_id
     WHERE m.medication_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates medication status or administration log
 */
async function updateMedicationStatus(medicationId, { status, remarks, review_date, administration_log }, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM medical_medication WHERE medication_id = ? AND prison_id = ?',
    [medicationId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Medication record not found.');
  }

  await pool.query(
    `UPDATE medical_medication SET
      status = COALESCE(?, status),
      remarks = COALESCE(?, remarks),
      review_date = COALESCE(?, review_date),
      administration_log = CASE 
        WHEN ? IS NOT NULL THEN CONCAT(COALESCE(administration_log, ''), '\n', ?)
        ELSE administration_log
      END
     WHERE medication_id = ? AND prison_id = ?`,
    [status, remarks, review_date, administration_log, administration_log, medicationId, prisonId]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_MEDICATION',
    resource: 'medical_medication',
    resourceId: medicationId,
    details: { status, remarks }
  });

  const [rows] = await pool.query(
    `SELECT m.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_medication m
     JOIN inmate i ON m.inmate_id = i.inmate_id
     WHERE m.medication_id = ?`,
    [medicationId]
  );

  return rows[0];
}

/**
 * Lists treatment records
 */
async function listTreatments({ prisonId, status = '', search = '', page = 1, limit = 15 }) {
  let whereClauses = ['t.prison_id = ?'];
  let params = [prisonId];

  if (status && status.trim()) {
    whereClauses.push('t.status = ?');
    params.push(status.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR t.treatment_reference LIKE ? OR t.diagnosis LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM medical_treatment t
     JOIN inmate i ON t.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      t.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS officer_name, s.designation AS officer_designation
    FROM medical_treatment t
    JOIN inmate i ON t.inmate_id = i.inmate_id
    JOIN staff s ON t.medical_officer_id = s.staff_id
    ${whereSql}
    ORDER BY t.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    treatments: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Creates a treatment record
 */
async function createTreatment(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `TRT-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO medical_treatment (
      treatment_reference, inmate_id, prison_id, medical_officer_id,
      treatment_category, diagnosis, start_date, end_date,
      status, follow_up_date, treatment_notes, progress_updates
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.treatment_category || 'GENERAL',
      data.diagnosis,
      data.start_date || new Date().toISOString().split('T')[0],
      data.end_date || null,
      data.status || 'IN_PROGRESS',
      data.follow_up_date || null,
      data.treatment_notes || null,
      data.progress_updates || 'Initial clinical treatment plan formulated.'
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_TREATMENT_PLAN',
    resource: 'medical_treatment',
    resourceId: res.insertId,
    details: { treatmentReference: ref, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT t.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_treatment t
     JOIN inmate i ON t.inmate_id = i.inmate_id
     WHERE t.treatment_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates a treatment record
 */
async function updateTreatment(treatmentId, data, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM medical_treatment WHERE treatment_id = ? AND prison_id = ?',
    [treatmentId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Treatment record not found.');
  }

  await pool.query(
    `UPDATE medical_treatment SET
      status = COALESCE(?, status),
      end_date = COALESCE(?, end_date),
      follow_up_date = COALESCE(?, follow_up_date),
      treatment_notes = COALESCE(?, treatment_notes),
      progress_updates = CASE 
        WHEN ? IS NOT NULL THEN CONCAT(COALESCE(progress_updates, ''), '\n', ?)
        ELSE progress_updates
      END
     WHERE treatment_id = ? AND prison_id = ?`,
    [data.status, data.end_date, data.follow_up_date, data.treatment_notes, data.progress_updates, data.progress_updates, treatmentId, prisonId]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_TREATMENT',
    resource: 'medical_treatment',
    resourceId: treatmentId,
    details: { status: data.status }
  });

  const [rows] = await pool.query(
    `SELECT t.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_treatment t
     JOIN inmate i ON t.inmate_id = i.inmate_id
     WHERE t.treatment_id = ?`,
    [treatmentId]
  );

  return rows[0];
}

/**
 * Lists emergency medical cases
 */
async function listEmergencies({ prisonId, status = '', priority = '', search = '', page = 1, limit = 15 }) {
  let whereClauses = ['e.prison_id = ?'];
  let params = [prisonId];

  if (status && status.trim()) {
    whereClauses.push('e.status = ?');
    params.push(status.trim());
  }

  if (priority && priority.trim()) {
    whereClauses.push('e.priority = ?');
    params.push(priority.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR e.emergency_reference LIKE ? OR e.location LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM medical_emergency e
     JOIN inmate i ON e.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      e.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      rep.full_name AS reported_by_name, asg.full_name AS assigned_officer_name
    FROM medical_emergency e
    JOIN inmate i ON e.inmate_id = i.inmate_id
    JOIN staff rep ON e.reported_by = rep.staff_id
    LEFT JOIN staff asg ON e.assigned_officer_id = asg.staff_id
    ${whereSql}
    ORDER BY e.priority = 'CRITICAL' DESC, e.reported_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    emergencies: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Creates an emergency medical record
 */
async function createEmergency(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `EMG-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO medical_emergency (
      emergency_reference, inmate_id, prison_id, reported_by, assigned_officer_id,
      location, reported_at, emergency_category, priority, status,
      initial_assessment, treatment_provided, resolution_notes
    ) VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.assigned_officer_id || staffId,
      data.location,
      data.emergency_category || 'TRAUMA',
      data.priority || 'HIGH',
      data.status || 'REPORTED',
      data.initial_assessment || null,
      data.treatment_provided || null,
      data.resolution_notes || null
    ]
  );

  // Dispatch emergency notification
  try {
    await pool.query(
      `INSERT INTO medical_notifications (prison_id, staff_id, title, message, category, priority, is_read)
       VALUES (?, ?, ?, ?, 'EMERGENCY', 'HIGH', 0)`,
      [
        prisonId,
        staffId,
        `Emergency Case Logged: ${ref} (${data.priority || 'HIGH'})`,
        `Emergency in ${data.location}. Immediate medical attention required.`
      ]
    );
  } catch (notifErr) {
    console.warn('[MedicalService] Emergency notification dispatch warning:', notifErr.message);
  }

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'LOG_MEDICAL_EMERGENCY',
    resource: 'medical_emergency',
    resourceId: res.insertId,
    details: { emergencyReference: ref, location: data.location, priority: data.priority }
  });

  const [rows] = await pool.query(
    `SELECT e.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_emergency e
     JOIN inmate i ON e.inmate_id = i.inmate_id
     WHERE e.emergency_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates an emergency medical case
 */
async function updateEmergency(emergencyId, data, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM medical_emergency WHERE emergency_id = ? AND prison_id = ?',
    [emergencyId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Emergency case not found.');
  }

  await pool.query(
    `UPDATE medical_emergency SET
      status = COALESCE(?, status),
      priority = COALESCE(?, priority),
      assigned_officer_id = COALESCE(?, assigned_officer_id),
      initial_assessment = COALESCE(?, initial_assessment),
      treatment_provided = COALESCE(?, treatment_provided),
      resolution_notes = COALESCE(?, resolution_notes)
     WHERE emergency_id = ? AND prison_id = ?`,
    [data.status, data.priority, data.assigned_officer_id, data.initial_assessment, data.treatment_provided, data.resolution_notes, emergencyId, prisonId]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_MEDICAL_EMERGENCY',
    resource: 'medical_emergency',
    resourceId: emergencyId,
    details: { status: data.status, resolutionNotes: data.resolution_notes }
  });

  const [rows] = await pool.query(
    `SELECT e.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_emergency e
     JOIN inmate i ON e.inmate_id = i.inmate_id
     WHERE e.emergency_id = ?`,
    [emergencyId]
  );

  return rows[0];
}

/**
 * Lists hospital referrals
 */
async function listReferrals({ prisonId, status = '', search = '', page = 1, limit = 15 }) {
  let whereClauses = ['r.prison_id = ?'];
  let params = [prisonId];

  if (status && status.trim()) {
    whereClauses.push('r.status = ?');
    params.push(status.trim());
  }

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR r.referral_reference LIKE ? OR r.hospital_name LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term, term);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [cntRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM medical_referral r
     JOIN inmate i ON r.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = cntRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      r.*,
      i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
      s.full_name AS referring_officer_name, s.designation AS referring_officer_designation
    FROM medical_referral r
    JOIN inmate i ON r.inmate_id = i.inmate_id
    JOIN staff s ON r.referred_by = s.staff_id
    ${whereSql}
    ORDER BY r.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    referrals: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Creates an external hospital referral
 */
async function createReferral(data, staffId, prisonId) {
  const refSuffix = Math.floor(100 + Math.random() * 900);
  const ref = `REF-${new Date().getFullYear()}-${refSuffix}`;

  const [res] = await pool.query(
    `INSERT INTO medical_referral (
      referral_reference, inmate_id, prison_id, referred_by,
      hospital_name, referral_date, appointment_date, reason_for_referral,
      status, follow_up_requirements
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ref,
      data.inmate_id,
      prisonId,
      staffId,
      data.hospital_name,
      data.referral_date || new Date().toISOString().split('T')[0],
      data.appointment_date || null,
      data.reason_for_referral,
      data.status || 'PENDING',
      data.follow_up_requirements || null
    ]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'CREATE_HOSPITAL_REFERRAL',
    resource: 'medical_referral',
    resourceId: res.insertId,
    details: { referralReference: ref, hospital: data.hospital_name, inmateId: data.inmate_id }
  });

  const [rows] = await pool.query(
    `SELECT r.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_referral r
     JOIN inmate i ON r.inmate_id = i.inmate_id
     WHERE r.referral_id = ?`,
    [res.insertId]
  );

  return rows[0];
}

/**
 * Updates a hospital referral
 */
async function updateReferral(referralId, data, staffId, prisonId) {
  const [existing] = await pool.query(
    'SELECT * FROM medical_referral WHERE referral_id = ? AND prison_id = ?',
    [referralId, prisonId]
  );
  if (!existing.length) {
    throw new Error('Hospital referral not found.');
  }

  await pool.query(
    `UPDATE medical_referral SET
      status = COALESCE(?, status),
      appointment_date = COALESCE(?, appointment_date),
      follow_up_requirements = COALESCE(?, follow_up_requirements)
     WHERE referral_id = ? AND prison_id = ?`,
    [data.status, data.appointment_date, data.follow_up_requirements, referralId, prisonId]
  );

  await logAuditEvent({
    userId: null,
    staffId,
    actionType: 'UPDATE_HOSPITAL_REFERRAL',
    resource: 'medical_referral',
    resourceId: referralId,
    details: { status: data.status }
  });

  const [rows] = await pool.query(
    `SELECT r.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
     FROM medical_referral r
     JOIN inmate i ON r.inmate_id = i.inmate_id
     WHERE r.referral_id = ?`,
    [referralId]
  );

  return rows[0];
}

/**
 * Generates comprehensive clinical reports
 */
async function getMedicalReports({ prisonId, reportType = 'APPOINTMENTS', startDate, endDate }) {
  const start = startDate || '2026-01-01';
  const end = endDate || new Date().toISOString().split('T')[0];

  let data = [];
  let summary = {};

  if (reportType === 'APPOINTMENTS') {
    const [rows] = await pool.query(
      `SELECT a.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS officer_name
       FROM medical_appointment a
       JOIN inmate i ON a.inmate_id = i.inmate_id
       JOIN staff s ON a.medical_officer_id = s.staff_id
       WHERE a.prison_id = ? AND a.appointment_date BETWEEN ? AND ?
       ORDER BY a.appointment_date DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalAppointments: rows.length,
      completed: rows.filter(r => r.status === 'COMPLETED').length,
      scheduled: rows.filter(r => r.status === 'SCHEDULED').length,
      cancelled: rows.filter(r => r.status === 'CANCELLED').length
    };
  } else if (reportType === 'ASSESSMENTS') {
    const [rows] = await pool.query(
      `SELECT a.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS assessor_name
       FROM medical_assessment a
       JOIN inmate i ON a.inmate_id = i.inmate_id
       JOIN staff s ON a.assessed_by = s.staff_id
       WHERE a.prison_id = ? AND a.assessment_date BETWEEN ? AND ?
       ORDER BY a.assessment_date DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = { totalAssessments: rows.length };
  } else if (reportType === 'TREATMENTS') {
    const [rows] = await pool.query(
      `SELECT t.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS officer_name
       FROM medical_treatment t
       JOIN inmate i ON t.inmate_id = i.inmate_id
       JOIN staff s ON t.medical_officer_id = s.staff_id
       WHERE t.prison_id = ? AND t.start_date BETWEEN ? AND ?
       ORDER BY t.start_date DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalTreatments: rows.length,
      inProgress: rows.filter(r => r.status === 'IN_PROGRESS').length,
      completed: rows.filter(r => r.status === 'COMPLETED').length
    };
  } else if (reportType === 'EMERGENCIES') {
    const [rows] = await pool.query(
      `SELECT e.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS reported_by_name
       FROM medical_emergency e
       JOIN inmate i ON e.inmate_id = i.inmate_id
       JOIN staff s ON e.reported_by = s.staff_id
       WHERE e.prison_id = ? AND DATE(e.reported_at) BETWEEN ? AND ?
       ORDER BY e.reported_at DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalEmergencies: rows.length,
      critical: rows.filter(r => r.priority === 'CRITICAL').length,
      resolved: rows.filter(r => r.status === 'RESOLVED' || r.status === 'CLOSED').length
    };
  } else if (reportType === 'REFERRALS') {
    const [rows] = await pool.query(
      `SELECT r.*, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name, s.full_name AS referred_by_name
       FROM medical_referral r
       JOIN inmate i ON r.inmate_id = i.inmate_id
       JOIN staff s ON r.referred_by = s.staff_id
       WHERE r.prison_id = ? AND r.referral_date BETWEEN ? AND ?
       ORDER BY r.referral_date DESC`,
      [prisonId, start, end]
    );
    data = rows;
    summary = {
      totalReferrals: rows.length,
      pending: rows.filter(r => r.status === 'PENDING').length,
      completed: rows.filter(r => r.status === 'COMPLETED').length
    };
  } else {
    // Workload summary
    const [apps] = await pool.query('SELECT COUNT(*) AS c FROM medical_appointment WHERE prison_id = ? AND appointment_date BETWEEN ? AND ?', [prisonId, start, end]);
    const [assess] = await pool.query('SELECT COUNT(*) AS c FROM medical_assessment WHERE prison_id = ? AND assessment_date BETWEEN ? AND ?', [prisonId, start, end]);
    const [treats] = await pool.query('SELECT COUNT(*) AS c FROM medical_treatment WHERE prison_id = ? AND start_date BETWEEN ? AND ?', [prisonId, start, end]);
    const [emergs] = await pool.query('SELECT COUNT(*) AS c FROM medical_emergency WHERE prison_id = ? AND DATE(reported_at) BETWEEN ? AND ?', [prisonId, start, end]);
    const [refs] = await pool.query('SELECT COUNT(*) AS c FROM medical_referral WHERE prison_id = ? AND referral_date BETWEEN ? AND ?', [prisonId, start, end]);
    summary = {
      appointmentsConducted: apps[0].c,
      assessmentsLogged: assess[0].c,
      treatmentsAdministered: treats[0].c,
      emergenciesResponded: emergs[0].c,
      referralsFacilitated: refs[0].c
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
 * Retrieves notifications for the Medical Officer
 */
async function getNotifications(staffId, prisonId) {
  const [rows] = await pool.query(
    `SELECT * FROM medical_notifications 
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
    'UPDATE medical_notifications SET is_read = 1 WHERE notification_id = ?',
    [notificationId]
  );
  return { success: true };
}

/**
 * Marks all notifications as read
 */
async function markAllNotificationsRead(staffId, prisonId) {
  await pool.query(
    'UPDATE medical_notifications SET is_read = 1 WHERE prison_id = ? AND (staff_id = ? OR staff_id IS NULL)',
    [prisonId, staffId]
  );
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
  listTreatments,
  createTreatment,
  updateTreatment,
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
