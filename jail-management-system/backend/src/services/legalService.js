const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const path = require('path');
const fs = require('fs');

/**
 * Resolves the operational prison_id for the logged-in legal officer
 */
function resolvePrisonId(authUser) {
  if (authUser.prisonId) return authUser.prisonId;
  return null;
}

/**
 * Dashboard Statistics Engine - 8 Real Database KPI Cards
 */
async function getStatistics(authUser) {
  const prisonId = resolvePrisonId(authUser);
  const wherePrisonCase = prisonId ? 'WHERE (c.prison_id = ? OR c.prison_id IS NULL)' : 'WHERE 1=1';
  const wherePrisonDoc = prisonId ? 'WHERE (d.prison_id = ? OR d.prison_id IS NULL)' : 'WHERE 1=1';
  const paramsCase = prisonId ? [prisonId] : [];
  const paramsDoc = prisonId ? [prisonId] : [];

  // 1. Total Active Legal Cases (OPEN, UNDER_REVIEW, PENDING_HEARING, PENDING_ORDER)
  const [[{ activeCases }]] = await pool.query(
    `SELECT COUNT(*) AS activeCases FROM courtcase c ${wherePrisonCase} AND c.case_status NOT IN ('CLOSED', 'ARCHIVED')`,
    paramsCase
  );

  // 2. Pending Court Hearings (SCHEDULED and date >= today)
  const [[{ pendingHearings }]] = await pool.query(
    `SELECT COUNT(*) AS pendingHearings 
     FROM courthearing h 
     JOIN courtcase c ON h.case_id = c.case_id 
     ${wherePrisonCase} AND h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE()`,
    paramsCase
  );

  // 3. Hearings Scheduled Today
  const [[{ hearingsToday }]] = await pool.query(
    `SELECT COUNT(*) AS hearingsToday 
     FROM courthearing h 
     JOIN courtcase c ON h.case_id = c.case_id 
     ${wherePrisonCase} AND h.hearing_status = 'SCHEDULED' AND h.hearing_date = CURDATE()`,
    paramsCase
  );

  // 4. Upcoming Court Hearings (date > today)
  const [[{ upcomingHearings }]] = await pool.query(
    `SELECT COUNT(*) AS upcomingHearings 
     FROM courthearing h 
     JOIN courtcase c ON h.case_id = c.case_id 
     ${wherePrisonCase} AND h.hearing_status = 'SCHEDULED' AND h.hearing_date > CURDATE()`,
    paramsCase
  );

  // 5. Pending Court Orders (Court orders awaiting verification/processing)
  const [[{ pendingOrders }]] = await pool.query(
    `SELECT COUNT(*) AS pendingOrders 
     FROM legal_document d 
     ${wherePrisonDoc} AND d.document_type IN ('COURT_ORDER', 'BAIL_ORDER', 'WARRANT') AND d.verification_status = 'PENDING_REVIEW'`,
    paramsDoc
  );

  // 6. Cases Requiring Legal Review (UNDER_REVIEW or PENDING_ORDER)
  const [[{ casesRequiringReview }]] = await pool.query(
    `SELECT COUNT(*) AS casesRequiringReview 
     FROM courtcase c 
     ${wherePrisonCase} AND c.case_status IN ('UNDER_REVIEW', 'PENDING_ORDER')`,
    paramsCase
  );

  // 7. Pending Legal Documents (All documents awaiting review)
  const [[{ pendingDocuments }]] = await pool.query(
    `SELECT COUNT(*) AS pendingDocuments 
     FROM legal_document d 
     ${wherePrisonDoc} AND d.verification_status = 'PENDING_REVIEW'`,
    paramsDoc
  );

  // 8. Recently Updated Cases (Within the last 7 days)
  const [[{ recentlyUpdatedCases }]] = await pool.query(
    `SELECT COUNT(*) AS recentlyUpdatedCases 
     FROM courtcase c 
     ${wherePrisonCase} AND c.updated_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
    paramsCase
  );

  return {
    totalActiveCases: Number(activeCases) || 0,
    pendingCourtHearings: Number(pendingHearings) || 0,
    hearingsToday: Number(hearingsToday) || 0,
    upcomingCourtHearings: Number(upcomingHearings) || 0,
    pendingCourtOrders: Number(pendingOrders) || 0,
    casesRequiringReview: Number(casesRequiringReview) || 0,
    pendingLegalDocuments: Number(pendingDocuments) || 0,
    recentlyUpdatedCases: Number(recentlyUpdatedCases) || 0
  };
}

/**
 * Dashboard Overview - Recent Data Snapshots
 */
async function getOverview(authUser) {
  const prisonId = resolvePrisonId(authUser);
  const caseFilter = prisonId ? 'WHERE (c.prison_id = ? OR c.prison_id IS NULL)' : 'WHERE 1=1';
  const params = prisonId ? [prisonId] : [];

  // Today & Upcoming Hearings
  const [hearings] = await pool.query(
    `SELECT 
      h.hearing_id, h.case_id, h.hearing_date, h.hearing_time, h.court_name, 
      h.court_room, h.judge_name, h.hearing_type, h.hearing_status, h.escort_required,
      c.case_number, c.offence,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name
    FROM courthearing h
    JOIN courtcase c ON h.case_id = c.case_id
    JOIN inmate i ON c.inmate_id = i.inmate_id
    ${caseFilter} AND h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE()
    ORDER BY h.hearing_date ASC, h.hearing_time ASC
    LIMIT 5`,
    params
  );

  // Urgent / High Priority Cases
  const [urgentCases] = await pool.query(
    `SELECT 
      c.case_id, c.case_number, c.court_name, c.case_type, c.case_category, c.offence,
      c.legal_status, c.case_status, c.priority, c.next_hearing_date,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name
    FROM courtcase c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    ${caseFilter} AND c.case_status NOT IN ('CLOSED', 'ARCHIVED')
    ORDER BY 
      CASE c.priority 
        WHEN 'URGENT' THEN 1 
        WHEN 'HIGH' THEN 2 
        WHEN 'MEDIUM' THEN 3 
        ELSE 4 
      END,
      c.next_hearing_date ASC
    LIMIT 5`,
    params
  );

  // Recent Legal Documents
  const docFilter = prisonId ? 'WHERE (d.prison_id = ? OR d.prison_id IS NULL)' : 'WHERE 1=1';
  const [recentDocs] = await pool.query(
    `SELECT 
      d.document_id, d.document_reference, d.document_type, d.title, d.file_name,
      d.file_size, d.verification_status, d.created_at,
      c.case_number,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name
    FROM legal_document d
    JOIN inmate i ON d.inmate_id = i.inmate_id
    LEFT JOIN courtcase c ON d.case_id = c.case_id
    ${docFilter}
    ORDER BY d.created_at DESC
    LIMIT 5`,
    params
  );

  // Active Legal Aid / Representation
  const repFilter = prisonId ? 'WHERE (r.prison_id = ? OR r.prison_id IS NULL)' : 'WHERE 1=1';
  const [activeReps] = await pool.query(
    `SELECT 
      r.representation_id, r.representative_name, r.representation_type, r.firm_organization,
      r.contact_phone, r.appointment_date, r.status,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name,
      c.case_number
    FROM legal_representation r
    JOIN inmate i ON r.inmate_id = i.inmate_id
    LEFT JOIN courtcase c ON r.case_id = c.case_id
    ${repFilter} AND r.status = 'ACTIVE'
    ORDER BY r.appointment_date DESC
    LIMIT 5`,
    params
  );

  return {
    todayHearings: hearings.filter(h => new Date(h.hearing_date).toISOString().split('T')[0] === new Date().toISOString().split('T')[0]),
    upcomingHearings: hearings,
    urgentCases,
    recentDocuments: recentDocs,
    activeRepresentations: activeReps
  };
}

/**
 * List Legal Cases with Search, Filtering & Pagination
 */
async function listCases({ search = '', status = '', court = '', priority = '', inmateId = null, page = 1, limit = 10, authUser }) {
  const prisonId = resolvePrisonId(authUser);
  const whereClauses = [];
  const params = [];

  if (prisonId) {
    whereClauses.push('(c.prison_id = ? OR c.prison_id IS NULL)');
    params.push(prisonId);
  }

  if (status) {
    whereClauses.push('c.case_status = ?');
    params.push(status);
  }

  if (court) {
    whereClauses.push('c.court_name LIKE ?');
    params.push(`%${court}%`);
  }

  if (priority) {
    whereClauses.push('c.priority = ?');
    params.push(priority);
  }

  if (inmateId) {
    whereClauses.push('c.inmate_id = ?');
    params.push(inmateId);
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(c.case_number LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ? OR c.offence LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  // Count total
  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM courtcase c 
     JOIN inmate i ON c.inmate_id = i.inmate_id 
     ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      c.case_id, c.inmate_id, c.prison_id, c.case_number, c.court_name, c.court_location,
      c.case_type, c.case_category, c.prosecuting_agency, c.offence, c.case_description,
      c.filing_date, c.next_hearing_date, c.legal_status, c.bail_status, c.bail_amount,
      c.case_status, c.priority, c.sentence_details, c.sentence_start_date, c.sentence_end_date,
      c.remarks, c.created_at, c.updated_at,
      i.inmate_number, i.full_name AS inmate_name, i.legal_status AS inmate_legal_status,
      p.prison_name,
      s.full_name AS assigned_officer_name
    FROM courtcase c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    LEFT JOIN prison p ON c.prison_id = p.prison_id
    LEFT JOIN staff s ON c.assigned_legal_officer_id = s.staff_id
    ${whereSql}
    ORDER BY c.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Get Case by ID (Including hearings, documents & representation)
 */
async function getCaseById(caseId, authUser) {
  const [cases] = await pool.query(
    `SELECT 
      c.*,
      i.inmate_number, i.first_name, i.last_name, i.full_name AS inmate_name,
      i.NIC, i.gender, i.admission_date, i.legal_status AS inmate_legal_status,
      p.prison_name,
      s.full_name AS assigned_officer_name
    FROM courtcase c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    LEFT JOIN prison p ON c.prison_id = p.prison_id
    LEFT JOIN staff s ON c.assigned_legal_officer_id = s.staff_id
    WHERE c.case_id = ?`,
    [caseId]
  );

  if (cases.length === 0) return null;
  const caseItem = cases[0];

  // Fetch hearings
  const [hearings] = await pool.query(
    `SELECT * FROM courthearing WHERE case_id = ? ORDER BY hearing_date DESC, hearing_time DESC`,
    [caseId]
  );

  // Fetch documents
  const [documents] = await pool.query(
    `SELECT d.*, s.full_name AS uploaded_by_name 
     FROM legal_document d 
     LEFT JOIN staff s ON d.uploaded_by = s.staff_id 
     WHERE d.case_id = ? 
     ORDER BY d.created_at DESC`,
    [caseId]
  );

  // Fetch representation
  const [representation] = await pool.query(
    `SELECT * FROM legal_representation WHERE case_id = ? ORDER BY appointment_date DESC`,
    [caseId]
  );

  return {
    ...caseItem,
    hearings,
    documents,
    representation
  };
}

/**
 * Register New Legal Case
 */
async function registerCase({ caseData, authUser, ipAddress, userAgent }) {
  const prisonId = resolvePrisonId(authUser) || caseData.prison_id || 1;

  // Verify inmate exists
  const [inmates] = await pool.query('SELECT inmate_id FROM inmate WHERE inmate_id = ?', [caseData.inmate_id]);
  if (inmates.length === 0) {
    const error = new Error(`Inmate with ID ${caseData.inmate_id} not found.`);
    error.statusCode = 404;
    throw error;
  }

  const [result] = await pool.execute(
    `INSERT INTO courtcase (
      inmate_id, prison_id, assigned_legal_officer_id, case_number, court_name,
      court_location, case_type, case_category, prosecuting_agency, offence,
      case_description, filing_date, next_hearing_date, legal_status,
      bail_status, bail_amount, case_status, priority, sentence_details,
      sentence_start_date, sentence_end_date, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      caseData.inmate_id,
      prisonId,
      authUser.staffId || null,
      caseData.case_number.trim(),
      caseData.court_name.trim(),
      caseData.court_location || null,
      caseData.case_type || 'MAGISTRATE_COURT',
      caseData.case_category || 'CRIMINAL',
      caseData.prosecuting_agency || 'Sri Lanka Police Department',
      caseData.offence.trim(),
      caseData.case_description || null,
      caseData.filing_date || new Date().toISOString().split('T')[0],
      caseData.next_hearing_date || null,
      caseData.legal_status || 'PENDING_HEARING',
      caseData.bail_status || 'NOT_APPLICABLE',
      caseData.bail_amount || 0.00,
      caseData.case_status || 'OPEN',
      caseData.priority || 'MEDIUM',
      caseData.sentence_details || null,
      caseData.sentence_start_date || null,
      caseData.sentence_end_date || null,
      caseData.remarks || null
    ]
  );

  const newCaseId = result.insertId;

  // If a next hearing date was supplied, automatically create the first hearing entry
  if (caseData.next_hearing_date) {
    await pool.execute(
      `INSERT INTO courthearing (
        case_id, hearing_date, hearing_time, court_name, court_room,
        hearing_type, hearing_status, escort_required, attendance_required, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, 'SCHEDULED', 1, 'PHYSICAL', ?)`,
      [
        newCaseId,
        caseData.next_hearing_date,
        caseData.hearing_time || '09:30:00',
        caseData.court_name.trim(),
        caseData.court_room || 'Court Room 01',
        caseData.hearing_type || 'INITIAL_HEARING',
        'Automatically scheduled on case filing'
      ]
    );
  }

  await logAuditEvent({
    userId: authUser.userId || null,
    actionType: 'LEGAL_CASE_REGISTERED',
    ipAddress,
    userAgent,
    details: { caseId: newCaseId, caseNumber: caseData.case_number, inmateId: caseData.inmate_id }
  });

  return await getCaseById(newCaseId, authUser);
}

/**
 * Update Authorized Legal Case Information
 */
async function updateCase(caseId, { updateData, authUser, ipAddress, userAgent }) {
  const currentCase = await getCaseById(caseId, authUser);
  if (!currentCase) {
    const error = new Error('Legal case not found');
    error.statusCode = 404;
    throw error;
  }

  const allowedFields = [
    'court_name', 'court_location', 'case_type', 'case_category', 'prosecuting_agency',
    'offence', 'case_description', 'next_hearing_date', 'legal_status', 'bail_status',
    'bail_amount', 'case_status', 'priority', 'sentence_details', 'sentence_start_date',
    'sentence_end_date', 'remarks', 'assigned_legal_officer_id'
  ];

  const updateClauses = [];
  const params = [];

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      updateClauses.push(`${field} = ?`);
      params.push(updateData[field]);
    }
  }

  if (updateClauses.length === 0) {
    return currentCase;
  }

  updateClauses.push('updated_at = NOW()');
  params.push(caseId);

  await pool.execute(`UPDATE courtcase SET ${updateClauses.join(', ')} WHERE case_id = ?`, params);

  await logAuditEvent({
    userId: authUser.userId || null,
    actionType: 'LEGAL_CASE_UPDATED',
    ipAddress,
    userAgent,
    details: { caseId, updatedFields: Object.keys(updateData) }
  });

  return await getCaseById(caseId, authUser);
}

/**
 * List Court Hearings
 */
async function listHearings({ date = '', status = '', type = '', search = '', page = 1, limit = 15, authUser }) {
  const prisonId = resolvePrisonId(authUser);
  const whereClauses = [];
  const params = [];

  if (prisonId) {
    whereClauses.push('(c.prison_id = ? OR c.prison_id IS NULL)');
    params.push(prisonId);
  }

  if (date) {
    whereClauses.push('h.hearing_date = ?');
    params.push(date);
  }

  if (status) {
    whereClauses.push('h.hearing_status = ?');
    params.push(status);
  }

  if (type) {
    whereClauses.push('h.hearing_type = ?');
    params.push(type);
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(c.case_number LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ? OR h.court_name LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM courthearing h
     JOIN courtcase c ON h.case_id = c.case_id
     JOIN inmate i ON c.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      h.*,
      c.case_number, c.offence, c.case_status, c.priority AS case_priority,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name, i.legal_status AS inmate_legal_status
    FROM courthearing h
    JOIN courtcase c ON h.case_id = c.case_id
    JOIN inmate i ON c.inmate_id = i.inmate_id
    ${whereSql}
    ORDER BY h.hearing_date DESC, h.hearing_time ASC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Schedule a Court Hearing
 */
async function scheduleHearing({ hearingData, authUser, ipAddress, userAgent }) {
  // Check case exists
  const [cases] = await pool.query('SELECT case_id, court_name FROM courtcase WHERE case_id = ?', [hearingData.case_id]);
  if (cases.length === 0) {
    const error = new Error(`Case ID ${hearingData.case_id} not found.`);
    error.statusCode = 404;
    throw error;
  }

  const [result] = await pool.execute(
    `INSERT INTO courthearing (
      case_id, hearing_date, hearing_time, court_name, court_room,
      judge_name, hearing_type, hearing_status, escort_required,
      attendance_required, outcome, next_hearing_date, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      hearingData.case_id,
      hearingData.hearing_date,
      hearingData.hearing_time || '09:30:00',
      hearingData.court_name || cases[0].court_name,
      hearingData.court_room || 'Court Room 01',
      hearingData.judge_name || null,
      hearingData.hearing_type || 'TRIAL',
      hearingData.hearing_status || 'SCHEDULED',
      hearingData.escort_required !== undefined ? (hearingData.escort_required ? 1 : 0) : 1,
      hearingData.attendance_required || 'PHYSICAL',
      hearingData.outcome || null,
      hearingData.next_hearing_date || null,
      hearingData.remarks || null
    ]
  );

  // Update next_hearing_date on parent case
  await pool.execute(
    `UPDATE courtcase SET next_hearing_date = ?, updated_at = NOW() WHERE case_id = ?`,
    [hearingData.hearing_date, hearingData.case_id]
  );

  await logAuditEvent({
    userId: authUser.userId || null,
    actionType: 'COURT_HEARING_SCHEDULED',
    ipAddress,
    userAgent,
    details: { hearingId: result.insertId, caseId: hearingData.case_id, date: hearingData.hearing_date }
  });

  const [created] = await pool.query('SELECT * FROM courthearing WHERE hearing_id = ?', [result.insertId]);
  return created[0];
}

/**
 * Update Court Hearing Details & Record Outcomes
 */
async function updateHearing(hearingId, { updateData, authUser, ipAddress, userAgent }) {
  const [hearings] = await pool.query('SELECT * FROM courthearing WHERE hearing_id = ?', [hearingId]);
  if (hearings.length === 0) {
    const error = new Error('Hearing not found');
    error.statusCode = 404;
    throw error;
  }

  const allowedFields = [
    'hearing_date', 'hearing_time', 'court_name', 'court_room', 'judge_name',
    'hearing_type', 'hearing_status', 'escort_required', 'attendance_required',
    'outcome', 'next_hearing_date', 'remarks'
  ];

  const updateClauses = [];
  const params = [];

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      updateClauses.push(`${field} = ?`);
      params.push(updateData[field]);
    }
  }

  if (updateClauses.length === 0) return hearings[0];

  updateClauses.push('updated_at = NOW()');
  params.push(hearingId);

  await pool.execute(`UPDATE courthearing SET ${updateClauses.join(', ')} WHERE hearing_id = ?`, params);

  // If next_hearing_date was recorded, update case record
  if (updateData.next_hearing_date) {
    await pool.execute(
      `UPDATE courtcase SET next_hearing_date = ?, updated_at = NOW() WHERE case_id = ?`,
      [updateData.next_hearing_date, hearings[0].case_id]
    );
  }

  await logAuditEvent({
    userId: authUser.userId || null,
    actionType: 'COURT_HEARING_UPDATED',
    ipAddress,
    userAgent,
    details: { hearingId, caseId: hearings[0].case_id, status: updateData.hearing_status }
  });

  const [updated] = await pool.query('SELECT * FROM courthearing WHERE hearing_id = ?', [hearingId]);
  return updated[0];
}

/**
 * List Legal Documents & Court Orders
 */
async function listDocuments({ type = '', status = '', search = '', inmateId = null, caseId = null, page = 1, limit = 15, authUser }) {
  const prisonId = resolvePrisonId(authUser);
  const whereClauses = [];
  const params = [];

  if (prisonId) {
    whereClauses.push('(d.prison_id = ? OR d.prison_id IS NULL)');
    params.push(prisonId);
  }

  if (type) {
    whereClauses.push('d.document_type = ?');
    params.push(type);
  }

  if (status) {
    whereClauses.push('d.verification_status = ?');
    params.push(status);
  }

  if (inmateId) {
    whereClauses.push('d.inmate_id = ?');
    params.push(inmateId);
  }

  if (caseId) {
    whereClauses.push('d.case_id = ?');
    params.push(caseId);
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(d.document_reference LIKE ? OR d.title LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM legal_document d
     JOIN inmate i ON d.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      d.*,
      c.case_number, c.court_name,
      i.inmate_number, i.full_name AS inmate_name,
      s.full_name AS uploaded_by_name,
      sv.full_name AS verified_by_name
    FROM legal_document d
    JOIN inmate i ON d.inmate_id = i.inmate_id
    LEFT JOIN courtcase c ON d.case_id = c.case_id
    LEFT JOIN staff s ON d.uploaded_by = s.staff_id
    LEFT JOIN staff sv ON d.verified_by = sv.staff_id
    ${whereSql}
    ORDER BY d.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Register / Upload Legal Document
 */
async function registerDocument({ docData, file, authUser, ipAddress, userAgent }) {
  const prisonId = resolvePrisonId(authUser) || docData.prison_id || 1;
  const docRef = docData.document_reference || `DOC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  // Default file metadata if handled via modal simulation or file upload
  const fileName = file ? file.filename : (docData.file_name || `${docRef.toLowerCase()}.pdf`);
  const origName = file ? file.originalname : (docData.original_name || fileName);
  const filePath = file ? file.path : (docData.file_path || `uploads/legal_documents/${fileName}`);
  const fileSize = file ? file.size : (docData.file_size || 204800);
  const mimeType = file ? file.mimetype : (docData.mime_type || 'application/pdf');

  const [result] = await pool.execute(
    `INSERT INTO legal_document (
      document_reference, case_id, inmate_id, prison_id, document_type,
      title, file_name, original_name, file_path, file_size,
      mime_type, verification_status, uploaded_by, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      docRef,
      docData.case_id || null,
      docData.inmate_id,
      prisonId,
      docData.document_type || 'COURT_ORDER',
      docData.title.trim(),
      fileName,
      origName,
      filePath,
      fileSize,
      mimeType,
      docData.verification_status || 'VERIFIED',
      authUser.staffId || 1,
      docData.remarks || null
    ]
  );

  await logAuditEvent({
    userId: authUser.userId || null,
    actionType: 'LEGAL_DOCUMENT_UPLOADED',
    ipAddress,
    userAgent,
    details: { documentId: result.insertId, documentRef: docRef, docType: docData.document_type }
  });

  const [created] = await pool.query('SELECT * FROM legal_document WHERE document_id = ?', [result.insertId]);
  return created[0];
}

/**
 * Verify / Change Status of Legal Document
 */
async function updateDocumentStatus(documentId, { verification_status, remarks, authUser, ipAddress, userAgent }) {
  const [docs] = await pool.query('SELECT * FROM legal_document WHERE document_id = ?', [documentId]);
  if (docs.length === 0) {
    const error = new Error('Document not found');
    error.statusCode = 404;
    throw error;
  }

  await pool.execute(
    `UPDATE legal_document 
     SET verification_status = ?, verified_by = ?, remarks = COALESCE(?, remarks), updated_at = NOW() 
     WHERE document_id = ?`,
    [verification_status, authUser.staffId || null, remarks || null, documentId]
  );

  await logAuditEvent({
    userId: authUser.userId || null,
    actionType: 'LEGAL_DOCUMENT_STATUS_CHANGED',
    ipAddress,
    userAgent,
    details: { documentId, newStatus: verification_status }
  });

  const [updated] = await pool.query('SELECT * FROM legal_document WHERE document_id = ?', [documentId]);
  return updated[0];
}

/**
 * List Legal Representation & Legal Aid Records
 */
async function listRepresentations({ search = '', status = '', type = '', inmateId = null, page = 1, limit = 15, authUser }) {
  const prisonId = resolvePrisonId(authUser);
  const whereClauses = [];
  const params = [];

  if (prisonId) {
    whereClauses.push('(r.prison_id = ? OR r.prison_id IS NULL)');
    params.push(prisonId);
  }

  if (status) {
    whereClauses.push('r.status = ?');
    params.push(status);
  }

  if (type) {
    whereClauses.push('r.representation_type = ?');
    params.push(type);
  }

  if (inmateId) {
    whereClauses.push('r.inmate_id = ?');
    params.push(inmateId);
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(r.representative_name LIKE ? OR r.firm_organization LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM legal_representation r
     JOIN inmate i ON r.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      r.*,
      c.case_number, c.court_name, c.offence,
      i.inmate_number, i.full_name AS inmate_name, i.legal_status AS inmate_legal_status
    FROM legal_representation r
    JOIN inmate i ON r.inmate_id = i.inmate_id
    LEFT JOIN courtcase c ON r.case_id = c.case_id
    ${whereSql}
    ORDER BY r.appointment_date DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Assign Legal Representative / Record Legal Aid
 */
async function assignRepresentation({ repData, authUser, ipAddress, userAgent }) {
  const prisonId = resolvePrisonId(authUser) || repData.prison_id || 1;

  const [result] = await pool.execute(
    `INSERT INTO legal_representation (
      inmate_id, case_id, prison_id, representative_name, representation_type,
      firm_organization, bar_registration_number, contact_phone, contact_email,
      appointment_date, status, consultation_notes, recorded_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      repData.inmate_id,
      repData.case_id || null,
      prisonId,
      repData.representative_name.trim(),
      repData.representation_type || 'PRIVATE_COUNSEL',
      repData.firm_organization || null,
      repData.bar_registration_number || null,
      repData.contact_phone || null,
      repData.contact_email || null,
      repData.appointment_date || new Date().toISOString().split('T')[0],
      repData.status || 'ACTIVE',
      repData.consultation_notes || null,
      authUser.staffId || 1
    ]
  );

  await logAuditEvent({
    userId: authUser.userId || null,
    actionType: 'LEGAL_REPRESENTATION_ASSIGNED',
    ipAddress,
    userAgent,
    details: { representationId: result.insertId, inmateId: repData.inmate_id, type: repData.representation_type }
  });

  const [created] = await pool.query('SELECT * FROM legal_representation WHERE representation_id = ?', [result.insertId]);
  return created[0];
}

/**
 * Retrieve Sentence & Release Records (Read-Only Certified Judicial Records)
 */
async function getSentenceRecords({ search = '', page = 1, limit = 15, authUser }) {
  const whereClauses = [];
  const params = [];

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(i.inmate_number LIKE ? OR i.full_name LIKE ? OR c.case_number LIKE ? OR r.court_order_reference LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM inmate i
     LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id
     LEFT JOIN releases r ON i.inmate_id = r.inmate_id
     ${whereSql}`,
    params
  );
  const total = countRows[0].total;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
      i.inmate_id, i.inmate_number, i.full_name, i.admission_date, i.legal_status, i.inmate_status,
      c.case_id, c.case_number, c.court_name, c.offence, c.sentence_details,
      c.sentence_start_date, c.sentence_end_date,
      r.release_id, r.release_date, r.release_type, r.release_status, r.court_order_reference,
      r.sentence_completion_date
    FROM inmate i
    LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id
    LEFT JOIN releases r ON i.inmate_id = r.inmate_id
    ${whereSql}
    ORDER BY i.admission_date DESC
    LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    }
  };
}

/**
 * Legal Tasks & Notifications
 */
async function getTasks(authUser) {
  const [tasks] = await pool.query(
    `SELECT * FROM officer_tasks 
     WHERE (staff_id = ? OR staff_id = 1) 
     ORDER BY 
       CASE status WHEN 'IN_PROGRESS' THEN 1 WHEN 'PENDING' THEN 2 ELSE 3 END,
       due_date ASC`,
    [authUser.staffId || 1]
  );
  return tasks;
}

async function updateTask(taskId, status, authUser) {
  await pool.execute('UPDATE officer_tasks SET status = ? WHERE task_id = ?', [status, taskId]);
  const [updated] = await pool.query('SELECT * FROM officer_tasks WHERE task_id = ?', [taskId]);
  return updated[0];
}

async function getNotifications(authUser) {
  const [notifications] = await pool.query(
    `SELECT * FROM officer_notifications 
     WHERE (recipient_staff_id = ? OR recipient_staff_id = 1 OR recipient_staff_id IS NULL) 
     ORDER BY is_read ASC, created_at DESC 
     LIMIT 20`,
    [authUser.staffId || 1]
  );
  return notifications;
}

async function markNotificationRead(notificationId) {
  await pool.execute('UPDATE officer_notifications SET is_read = 1 WHERE notification_id = ?', [notificationId]);
  return { success: true };
}

/**
 * Legal Reports Engine
 */
async function generateReport({ reportType = 'CASES_BY_STATUS', startDate = null, endDate = null, authUser }) {
  const prisonId = resolvePrisonId(authUser);

  if (reportType === 'CASES_BY_STATUS') {
    const [rows] = await pool.query(
      `SELECT case_status, COUNT(*) AS count 
       FROM courtcase 
       ${prisonId ? 'WHERE prison_id = ? OR prison_id IS NULL' : ''} 
       GROUP BY case_status`,
      prisonId ? [prisonId] : []
    );
    return { reportType, generatedAt: new Date().toISOString(), data: rows };
  } else if (reportType === 'UPCOMING_HEARINGS') {
    const [rows] = await pool.query(
      `SELECT h.hearing_date, h.hearing_time, h.court_name, h.hearing_type, c.case_number, i.full_name AS inmate_name
       FROM courthearing h
       JOIN courtcase c ON h.case_id = c.case_id
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE h.hearing_date >= CURDATE()
       ORDER BY h.hearing_date ASC, h.hearing_time ASC
       LIMIT 30`
    );
    return { reportType, generatedAt: new Date().toISOString(), data: rows };
  } else if (reportType === 'COURT_ORDERS') {
    const [rows] = await pool.query(
      `SELECT d.document_reference, d.document_type, d.title, d.verification_status, d.created_at, i.full_name AS inmate_name
       FROM legal_document d
       JOIN inmate i ON d.inmate_id = i.inmate_id
       ORDER BY d.created_at DESC
       LIMIT 30`
    );
    return { reportType, generatedAt: new Date().toISOString(), data: rows };
  }

  // Default summary
  return await getStatistics(authUser);
}

/**
 * 10. Prisoner Legal Records (Comprehensive Inmate Legal Dossier Directory)
 */
async function getPrisonerLegalRecords({ search = '', legalStatus = '', page = 1, limit = 15, authUser }) {
  const prisonId = resolvePrisonId(authUser);
  const whereClauses = [];
  const params = [];

  if (prisonId) {
    whereClauses.push('(i.prison_id = ? OR i.prison_id IS NULL)');
    params.push(prisonId);
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(i.inmate_number LIKE ? OR i.full_name LIKE ? OR i.NIC LIKE ?)');
    params.push(q, q, q);
  }

  if (legalStatus && legalStatus.trim()) {
    whereClauses.push('i.legal_status = ?');
    params.push(legalStatus.trim());
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM inmate i ${whereSql}`,
    params
  );
  const total = countRows[0]?.total || 0;

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT 
       i.inmate_id, i.inmate_number, i.full_name, i.NIC, i.gender,
       i.date_of_birth, i.admission_date, i.legal_status, i.inmate_status,
       COUNT(DISTINCT c.case_id) AS total_cases,
       SUM(CASE WHEN c.case_status NOT IN ('CLOSED', 'ARCHIVED') THEN 1 ELSE 0 END) AS active_cases,
       MIN(CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE() THEN h.hearing_date ELSE NULL END) AS next_hearing_date,
       MAX(r.sentence_completion_date) AS sentence_completion_date
     FROM inmate i
     LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id
     LEFT JOIN courthearing h ON c.case_id = h.case_id
     LEFT JOIN releases r ON i.inmate_id = r.inmate_id
     ${whereSql}
     GROUP BY i.inmate_id
     ORDER BY i.admission_date DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)) || 1
    }
  };
}

/**
 * 11. Case Updates Chronological Event Log
 */
async function getCaseUpdates({ page = 1, limit = 20, authUser }) {
  const prisonId = resolvePrisonId(authUser);
  const wherePrisonCase = prisonId ? 'WHERE (c.prison_id = ? OR c.prison_id IS NULL)' : '';
  const wherePrisonDoc = prisonId ? 'WHERE (d.prison_id = ? OR d.prison_id IS NULL)' : '';
  const paramsCase = prisonId ? [prisonId] : [];
  const paramsDoc = prisonId ? [prisonId] : [];

  const [hearings] = await pool.query(
    `SELECT 
       'HEARING_OUTCOME' AS event_type,
       h.hearing_id AS entity_id,
       h.hearing_date AS event_date,
       h.updated_at AS timestamp,
       c.case_id,
       c.case_number,
       i.inmate_id,
       i.inmate_number,
       i.full_name AS inmate_name,
       CONCAT('Hearing at ', h.court_name, ' (', h.hearing_type, '): ', COALESCE(h.outcome, h.hearing_status)) AS summary,
       h.hearing_status AS status
     FROM courthearing h
     JOIN courtcase c ON h.case_id = c.case_id
     JOIN inmate i ON c.inmate_id = i.inmate_id
     ${wherePrisonCase}
     ORDER BY h.updated_at DESC
     LIMIT ?`,
    [...paramsCase, Number(limit)]
  );

  const [documents] = await pool.query(
    `SELECT 
       'DOCUMENT_FILED' AS event_type,
       d.document_id AS entity_id,
       DATE(d.created_at) AS event_date,
       d.created_at AS timestamp,
       c.case_id,
       COALESCE(c.case_number, 'UNASSIGNED') AS case_number,
       i.inmate_id,
       i.inmate_number,
       i.full_name AS inmate_name,
       CONCAT('Legal Document Filed: ', d.title, ' [', d.document_type, ']') AS summary,
       d.verification_status AS status
     FROM legal_document d
     JOIN inmate i ON d.inmate_id = i.inmate_id
     LEFT JOIN courtcase c ON d.case_id = c.case_id
     ${wherePrisonDoc}
     ORDER BY d.created_at DESC
     LIMIT ?`,
    [...paramsDoc, Number(limit)]
  );

  const [cases] = await pool.query(
    `SELECT 
       'CASE_REGISTERED' AS event_type,
       c.case_id AS entity_id,
       c.filing_date AS event_date,
       c.created_at AS timestamp,
       c.case_id,
       c.case_number,
       i.inmate_id,
       i.inmate_number,
       i.full_name AS inmate_name,
       CONCAT('New Legal Case Registered: ', c.court_name, ' - Offence: ', c.offence) AS summary,
       c.case_status AS status
     FROM courtcase c
     JOIN inmate i ON c.inmate_id = i.inmate_id
     ${wherePrisonCase}
     ORDER BY c.created_at DESC
     LIMIT ?`,
    [...paramsCase, Number(limit)]
  );

  const allEvents = [...hearings, ...documents, ...cases]
    .sort((a, b) => new Date(b.timestamp || b.event_date) - new Date(a.timestamp || a.event_date))
    .slice(0, Number(limit));

  return allEvents;
}

module.exports = {
  getStatistics,
  getOverview,
  listCases,
  getCaseById,
  registerCase,
  updateCase,
  listHearings,
  scheduleHearing,
  updateHearing,
  listDocuments,
  registerDocument,
  updateDocumentStatus,
  listRepresentations,
  assignRepresentation,
  getSentenceRecords,
  getTasks,
  updateTask,
  getNotifications,
  markNotificationRead,
  generateReport,
  getPrisonerLegalRecords,
  getCaseUpdates
};
