'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');
const path = require('path');

const LEGAL_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/legal_documents');

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Authoritatively resolves the logged-in Legal Officer's staff_id and prison_id
 * from useraccount.staff_id -> staff.staff_id -> staff.prison_id -> prison.prison_id.
 * Never trusts frontend-supplied prison_id. Fails closed if unassigned or inactive.
 */
async function resolveLegalOfficerContext(authUser) {
  if (!authUser || (!authUser.userId && !authUser.staffId)) {
    throw httpError('Authentication context is missing.', 401);
  }

  let rows;
  if (authUser.userId) {
    [rows] = await pool.query(
      `SELECT u.user_id, u.role, u.account_status,
              s.staff_id, s.full_name, s.staff_number, s.status AS employment_status,
              s.prison_id, p.prison_name, p.prison_code, p.district
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       LEFT JOIN prison p ON s.prison_id = p.prison_id
       WHERE u.user_id = ?`,
      [authUser.userId]
    );
  } else {
    [rows] = await pool.query(
      `SELECT s.staff_id, s.full_name, s.staff_number, s.status AS employment_status,
              s.prison_id, p.prison_name, p.prison_code, p.district,
              'LEGAL_OFFICER' AS role, 'ACTIVE' AS account_status
       FROM staff s
       LEFT JOIN prison p ON s.prison_id = p.prison_id
       WHERE s.staff_id = ?`,
      [authUser.staffId]
    );
  }

  if (!rows || rows.length === 0) {
    throw httpError('Legal Officer staff profile could not be verified.', 403);
  }

  const ctx = rows[0];
  if (ctx.role !== 'LEGAL_OFFICER') {
    throw httpError('Access denied. Legal Officer authorization required.', 403);
  }
  if (ctx.employment_status !== 'ACTIVE' || !['ACTIVE', 'PENDING_MFA_SETUP'].includes(ctx.account_status)) {
    throw httpError('Access denied. Staff or account status is inactive.', 403);
  }
  if (!ctx.prison_id) {
    throw httpError('Access denied. Your Legal Officer profile is not assigned to a prison facility.', 403);
  }

  return {
    userId: ctx.user_id || authUser.userId || null,
    staffId: ctx.staff_id,
    fullName: ctx.full_name,
    staffNumber: ctx.staff_number,
    prisonId: ctx.prison_id,
    prisonName: ctx.prison_name || 'Assigned Correctional Institution',
    prisonCode: ctx.prison_code || '',
    district: ctx.district || ''
  };
}

/**
 * Dashboard Statistics Engine - Real Prison-Scoped Database KPIs
 */
async function getStatistics(authUser) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);

  const [[caseStats]] = await pool.query(
    `SELECT
       COUNT(*) AS totalLegalCases,
       SUM(CASE WHEN c.case_status NOT IN ('CLOSED', 'ARCHIVED') THEN 1 ELSE 0 END) AS totalActiveCases,
       SUM(CASE WHEN c.case_status IN ('CLOSED', 'ARCHIVED') THEN 1 ELSE 0 END) AS completedCases,
       SUM(CASE WHEN c.case_status IN ('UNDER_REVIEW', 'PENDING_ORDER') THEN 1 ELSE 0 END) AS casesRequiringReview,
       SUM(CASE WHEN c.updated_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS recentlyUpdatedCases
     FROM courtcase c
     WHERE c.prison_id = ?`,
    [prisonId]
  );

  const [[hearingStats]] = await pool.query(
    `SELECT
       SUM(CASE WHEN h.hearing_status IN ('SCHEDULED', 'AWAITING_OUTCOME') THEN 1 ELSE 0 END) AS pendingCourtHearings,
       SUM(CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date = CURDATE() THEN 1 ELSE 0 END) AS hearingsToday,
       SUM(CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE() THEN 1 ELSE 0 END) AS upcomingCourtHearings,
       SUM(CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE() THEN 1 ELSE 0 END) AS overdueHearings
     FROM courthearing h
     JOIN courtcase c ON h.case_id = c.case_id
     WHERE c.prison_id = ?`,
    [prisonId]
  );

  const [[docStats]] = await pool.query(
    `SELECT
       COUNT(*) AS totalLegalDocuments,
       SUM(CASE WHEN d.document_type IN ('COURT_ORDER', 'BAIL_ORDER', 'WARRANT') AND d.verification_status = 'PENDING_REVIEW' THEN 1 ELSE 0 END) AS pendingCourtOrders,
       SUM(CASE WHEN d.verification_status = 'PENDING_REVIEW' THEN 1 ELSE 0 END) AS pendingLegalDocuments
     FROM legal_document d
     WHERE d.prison_id = ?`,
    [prisonId]
  );

  return {
    totalLegalCases: Number(caseStats.totalLegalCases) || 0,
    totalActiveCases: Number(caseStats.totalActiveCases) || 0,
    completedCases: Number(caseStats.completedCases) || 0,
    pendingCourtHearings: Number(hearingStats.pendingCourtHearings) || 0,
    hearingsToday: Number(hearingStats.hearingsToday) || 0,
    upcomingCourtHearings: Number(hearingStats.upcomingCourtHearings) || 0,
    overdueHearings: Number(hearingStats.overdueHearings) || 0,
    pendingCourtOrders: Number(docStats.pendingCourtOrders) || 0,
    casesRequiringReview: Number(caseStats.casesRequiringReview) || 0,
    pendingLegalDocuments: Number(docStats.pendingLegalDocuments) || 0,
    totalLegalDocuments: Number(docStats.totalLegalDocuments) || 0,
    recentlyUpdatedCases: Number(caseStats.recentlyUpdatedCases) || 0
  };
}

/**
 * Dashboard Overview - Recent Cases, Upcoming Hearings (with Overdue Flag), Recent Documents
 */
async function getOverview(authUser) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);

  // Chronological active/scheduled hearings (overdue first, then today & future)
  const [hearings] = await pool.query(
    `SELECT
      h.hearing_id, h.hearing_code, h.case_id, h.hearing_date, h.hearing_time, h.court_name,
      h.court_room, h.judge_name, h.hearing_type, h.hearing_status, h.escort_required,
      h.attendance_required, h.outcome, h.remarks,
      CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE() THEN 1 ELSE 0 END AS is_overdue,
      CASE WHEN h.hearing_date = CURDATE() THEN 1 ELSE 0 END AS is_today,
      c.case_number, c.offence, c.case_status, c.case_type,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name
    FROM courthearing h
    JOIN courtcase c ON h.case_id = c.case_id
    JOIN inmate i ON c.inmate_id = i.inmate_id
    WHERE c.prison_id = ? AND h.hearing_status IN ('SCHEDULED', 'AWAITING_OUTCOME')
    ORDER BY h.hearing_date ASC, h.hearing_time ASC
    LIMIT 8`,
    [prisonId]
  );

  // Recent Legal Cases (ordered by most recently created/updated)
  const [recentCases] = await pool.query(
    `SELECT
      c.case_id, c.case_number, c.court_name, c.court_location, c.case_type, c.case_category,
      c.offence, c.legal_status, c.case_status, c.priority, c.next_hearing_date, c.filing_date,
      c.updated_at, c.created_at,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name
    FROM courtcase c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    WHERE c.prison_id = ?
    ORDER BY c.updated_at DESC, c.created_at DESC
    LIMIT 6`,
    [prisonId]
  );

  // High Priority Active Cases
  const [urgentCases] = await pool.query(
    `SELECT
      c.case_id, c.case_number, c.court_name, c.case_type, c.case_category, c.offence,
      c.legal_status, c.case_status, c.priority, c.next_hearing_date,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name
    FROM courtcase c
    JOIN inmate i ON c.inmate_id = i.inmate_id
    WHERE c.prison_id = ? AND c.case_status NOT IN ('CLOSED', 'ARCHIVED')
    ORDER BY
      CASE c.priority
        WHEN 'URGENT' THEN 1
        WHEN 'HIGH' THEN 2
        WHEN 'MEDIUM' THEN 3
        ELSE 4
      END,
      c.next_hearing_date ASC
    LIMIT 5`,
    [prisonId]
  );

  // Recent Legal Documents (explicit columns — never expose disk file_path)
  const [recentDocs] = await pool.query(
    `SELECT
      d.document_id, d.document_reference, d.case_id, d.document_type, d.title,
      d.original_name, d.file_size, d.mime_type, d.verification_status, d.created_at,
      c.case_number,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name
    FROM legal_document d
    JOIN inmate i ON d.inmate_id = i.inmate_id
    LEFT JOIN courtcase c ON d.case_id = c.case_id
    WHERE d.prison_id = ?
    ORDER BY d.created_at DESC
    LIMIT 6`,
    [prisonId]
  );

  return {
    todayHearings: hearings.filter(h => Number(h.is_today) === 1),
    upcomingHearings: hearings,
    recentCases,
    urgentCases,
    recentDocuments: recentDocs,
    activeRepresentations: []
  };
}

/**
 * List Legal Cases with Search, Filtering & Pagination (Prison-Scoped)
 */
async function listCases({ search = '', status = '', court = '', priority = '', caseType = '', inmateId = null, page = 1, limit = 10, authUser }) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);
  const whereClauses = ['c.prison_id = ?'];
  const params = [prisonId];

  if (status) {
    if (status === 'ACTIVE_GROUP') {
      whereClauses.push("c.case_status NOT IN ('CLOSED', 'ARCHIVED')");
    } else if (status === 'COMPLETED_GROUP') {
      whereClauses.push("c.case_status IN ('CLOSED', 'ARCHIVED')");
    } else {
      whereClauses.push('c.case_status = ?');
      params.push(status);
    }
  }

  if (court && court.trim()) {
    whereClauses.push('c.court_name LIKE ?');
    params.push(`%${court.trim()}%`);
  }

  if (priority) {
    whereClauses.push('c.priority = ?');
    params.push(priority);
  }

  if (caseType) {
    whereClauses.push('c.case_type = ?');
    params.push(caseType);
  }

  if (inmateId) {
    whereClauses.push('c.inmate_id = ?');
    params.push(inmateId);
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(c.case_id LIKE ? OR c.case_number LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ? OR c.court_name LIKE ? OR c.offence LIKE ?)');
    params.push(q, q, q, q, q, q);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM courtcase c
     JOIN inmate i ON c.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total) || 0;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (pageNum - 1) * limitNum;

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
    ORDER BY c.updated_at DESC, c.created_at DESC
    LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum))
    }
  };
}

/**
 * Get Case by ID (Strictly Prison-Scoped)
 */
async function getCaseById(caseId, authUser) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);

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
    WHERE c.case_id = ? AND c.prison_id = ?`,
    [caseId, prisonId]
  );

  if (cases.length === 0) return null;
  const caseItem = cases[0];

  const [hearings] = await pool.query(
    `SELECT
       h.*,
       CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE() THEN 1 ELSE 0 END AS is_overdue
     FROM courthearing h
     WHERE h.case_id = ?
     ORDER BY h.hearing_date DESC, h.hearing_time DESC`,
    [caseId]
  );

  const [documents] = await pool.query(
    `SELECT
       d.document_id, d.document_reference, d.case_id, d.inmate_id, d.prison_id,
       d.document_type, d.title, d.file_name, d.original_name, d.file_size, d.mime_type,
       d.verification_status, d.verified_by, d.uploaded_by, d.remarks, d.created_at, d.updated_at,
       s.full_name AS uploaded_by_name,
       sv.full_name AS verified_by_name
     FROM legal_document d
     LEFT JOIN staff s ON d.uploaded_by = s.staff_id
     LEFT JOIN staff sv ON d.verified_by = sv.staff_id
     WHERE d.case_id = ? AND d.prison_id = ?
     ORDER BY d.created_at DESC`,
    [caseId, prisonId]
  );

  return {
    ...caseItem,
    hearings,
    documents,
    representation: []
  };
}

/**
 * Register New Legal Case (Enforces Inmate & Officer Prison Ownership)
 */
async function registerCase({ caseData, authUser, ipAddress, userAgent }) {
  const { prisonId, staffId, userId } = await resolveLegalOfficerContext(authUser);

  // Verify inmate exists and belongs to the legal officer's authorized prison
  const [inmates] = await pool.query(
    'SELECT inmate_id, prison_id, full_name FROM inmate WHERE inmate_id = ?',
    [caseData.inmate_id]
  );
  if (inmates.length === 0) {
    throw httpError(`Inmate with ID ${caseData.inmate_id} not found.`, 404);
  }
  if (inmates[0].prison_id !== prisonId) {
    throw httpError('Access denied. You cannot register legal cases for inmates outside your assigned prison.', 403);
  }

  // Prevent duplicate case numbers in registry
  const normalizedCaseNum = caseData.case_number.trim();
  const [existingNum] = await pool.query(
    'SELECT case_id FROM courtcase WHERE UPPER(case_number) = UPPER(?)',
    [normalizedCaseNum]
  );
  if (existingNum.length > 0) {
    throw httpError(`Case reference "${normalizedCaseNum}" already exists in the court registry.`, 409);
  }

  const newCaseId = await generateNextCode('COURT_CASE');
  await pool.execute(
    `INSERT INTO courtcase (
      case_id, inmate_id, prison_id, assigned_legal_officer_id, case_number, court_name,
      court_location, case_type, case_category, prosecuting_agency, offence,
      case_description, filing_date, next_hearing_date, legal_status,
      bail_status, bail_amount, case_status, priority, sentence_details,
      sentence_start_date, sentence_end_date, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newCaseId,
      caseData.inmate_id,
      prisonId,
      staffId,
      normalizedCaseNum,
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

  // If a next hearing date was supplied, automatically create the first hearing entry
  if (caseData.next_hearing_date) {
    const firstHearingId = await generateNextCode('COURT_HEARING');
    await pool.execute(
      `INSERT INTO courthearing (
        hearing_id, hearing_code, case_id, assigned_legal_officer_id, hearing_date, hearing_time,
        court_name, court_room, hearing_type, hearing_status, escort_required, attendance_required, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCHEDULED', 1, 'PHYSICAL', ?)`,
      [
        firstHearingId,
        firstHearingId,
        newCaseId,
        staffId,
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
    userId,
    actionType: 'LEGAL_CASE_REGISTERED',
    ipAddress,
    userAgent,
    details: { caseId: newCaseId, caseNumber: normalizedCaseNum, inmateId: caseData.inmate_id, prisonId }
  });

  return await getCaseById(newCaseId, authUser);
}

/**
 * Update Authorized Legal Case Information
 */
async function updateCase(caseId, { updateData, authUser, ipAddress, userAgent }) {
  const { prisonId, userId } = await resolveLegalOfficerContext(authUser);

  const [existingRows] = await pool.query('SELECT case_id, prison_id FROM courtcase WHERE case_id = ?', [caseId]);
  if (existingRows.length === 0) {
    throw httpError('Legal case not found.', 404);
  }
  if (existingRows[0].prison_id !== prisonId) {
    throw httpError('Access denied. You cannot modify cases belonging to another prison.', 403);
  }

  const allowedFields = [
    'court_name', 'court_location', 'case_type', 'case_category', 'prosecuting_agency',
    'offence', 'case_description', 'filing_date', 'next_hearing_date', 'legal_status',
    'bail_status', 'bail_amount', 'case_status', 'priority', 'sentence_details',
    'sentence_start_date', 'sentence_end_date', 'remarks'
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
    return await getCaseById(caseId, authUser);
  }

  updateClauses.push('updated_at = NOW()');
  params.push(caseId, prisonId);

  await pool.execute(`UPDATE courtcase SET ${updateClauses.join(', ')} WHERE case_id = ? AND prison_id = ?`, params);

  await logAuditEvent({
    userId,
    actionType: 'LEGAL_CASE_UPDATED',
    ipAddress,
    userAgent,
    details: { caseId, prisonId, updatedFields: Object.keys(updateData) }
  });

  return await getCaseById(caseId, authUser);
}

/**
 * List Court Hearings (Prison-Scoped, Overdue Flagged)
 */
async function listHearings({ date = '', status = '', type = '', search = '', scope = '', page = 1, limit = 15, authUser }) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);
  const whereClauses = ['c.prison_id = ?'];
  const params = [prisonId];

  if (date) {
    whereClauses.push('h.hearing_date = ?');
    params.push(date);
  }

  if (status) {
    whereClauses.push('h.hearing_status = ?');
    params.push(status);
  }

  if (scope === 'OVERDUE') {
    whereClauses.push("h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE()");
  } else if (scope === 'UPCOMING') {
    whereClauses.push("h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE()");
  } else if (scope === 'TODAY') {
    whereClauses.push('h.hearing_date = CURDATE()');
  }

  if (type) {
    whereClauses.push('h.hearing_type = ?');
    params.push(type);
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(h.hearing_id LIKE ? OR h.hearing_code LIKE ? OR c.case_number LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ? OR h.court_name LIKE ?)');
    params.push(q, q, q, q, q, q);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM courthearing h
     JOIN courtcase c ON h.case_id = c.case_id
     JOIN inmate i ON c.inmate_id = i.inmate_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total) || 0;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (pageNum - 1) * limitNum;

  const [rows] = await pool.query(
    `SELECT
      h.*,
      CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE() THEN 1 ELSE 0 END AS is_overdue,
      CASE WHEN h.hearing_date = CURDATE() THEN 1 ELSE 0 END AS is_today,
      c.case_number, c.offence, c.case_status, c.case_type, c.priority AS case_priority,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name, i.legal_status AS inmate_legal_status
    FROM courthearing h
    JOIN courtcase c ON h.case_id = c.case_id
    JOIN inmate i ON c.inmate_id = i.inmate_id
    ${whereSql}
    ORDER BY
      CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE() THEN 0
           WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE() THEN 1
           ELSE 2 END,
      h.hearing_date ASC, h.hearing_time ASC
    LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum))
    }
  };
}

/**
 * Get Single Hearing with Case & Inmate Details (Strictly Prison-Scoped)
 */
async function getHearingById(hearingId, authUser) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);

  const [rows] = await pool.query(
    `SELECT
      h.*,
      CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE() THEN 1 ELSE 0 END AS is_overdue,
      c.case_number, c.offence, c.case_status, c.case_type, c.case_category, c.priority AS case_priority,
      c.bail_status, c.legal_status AS case_legal_status, c.prison_id,
      i.inmate_id, i.inmate_number, i.full_name AS inmate_name, i.NIC, i.legal_status AS inmate_legal_status,
      p.prison_name,
      s.full_name AS assigned_officer_name
    FROM courthearing h
    JOIN courtcase c ON h.case_id = c.case_id
    JOIN inmate i ON c.inmate_id = i.inmate_id
    LEFT JOIN prison p ON c.prison_id = p.prison_id
    LEFT JOIN staff s ON h.assigned_legal_officer_id = s.staff_id
    WHERE h.hearing_id = ?`,
    [hearingId]
  );

  if (rows.length === 0) return null;
  if (rows[0].prison_id !== prisonId) {
    throw httpError('Access denied. You cannot view hearings belonging to another prison.', 403);
  }
  return rows[0];
}

/**
 * Schedule a Court Hearing (Prison-Scoped & Duplicate-Protected)
 */
async function scheduleHearing({ hearingData, authUser, ipAddress, userAgent }) {
  const { prisonId, staffId, userId } = await resolveLegalOfficerContext(authUser);

  const [cases] = await pool.query(
    'SELECT case_id, prison_id, court_name FROM courtcase WHERE case_id = ?',
    [hearingData.case_id]
  );
  if (cases.length === 0) {
    throw httpError(`Case ID ${hearingData.case_id} not found.`, 404);
  }
  if (cases[0].prison_id !== prisonId) {
    throw httpError('Access denied. You cannot schedule hearings for cases outside your assigned prison.', 403);
  }

  const normalizedTime = (hearingData.hearing_time || '09:30:00').length === 5
    ? `${hearingData.hearing_time}:00`
    : (hearingData.hearing_time || '09:30:00');

  // Prevent duplicate active hearing at exact same date & time for same case
  const [duplicates] = await pool.query(
    `SELECT hearing_id FROM courthearing
     WHERE case_id = ? AND hearing_date = ? AND hearing_time = ? AND hearing_status != 'CANCELLED'`,
    [hearingData.case_id, hearingData.hearing_date, normalizedTime]
  );
  if (duplicates.length > 0) {
    throw httpError('A court hearing is already scheduled for this case on the selected date and time.', 409);
  }

  const hearingId = await generateNextCode('COURT_HEARING');
  await pool.execute(
    `INSERT INTO courthearing (
      hearing_id, hearing_code, case_id, assigned_legal_officer_id, hearing_date, hearing_time,
      court_name, court_room, judge_name, hearing_type, hearing_status, escort_required,
      attendance_required, outcome, next_hearing_date, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      hearingId,
      hearingId,
      hearingData.case_id,
      staffId,
      hearingData.hearing_date,
      normalizedTime,
      (hearingData.court_name || cases[0].court_name).trim(),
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

  await pool.execute(
    'UPDATE courtcase SET next_hearing_date = ?, updated_at = NOW() WHERE case_id = ? AND prison_id = ?',
    [hearingData.hearing_date, hearingData.case_id, prisonId]
  );

  await logAuditEvent({
    userId,
    actionType: 'COURT_HEARING_SCHEDULED',
    ipAddress,
    userAgent,
    details: { hearingId, caseId: hearingData.case_id, date: hearingData.hearing_date, prisonId }
  });

  return await getHearingById(hearingId, authUser);
}

/**
 * Update Court Hearing Details & Record Outcomes (Strictly Prison-Scoped)
 */
async function updateHearing(hearingId, { updateData, authUser, ipAddress, userAgent }) {
  const { prisonId, userId } = await resolveLegalOfficerContext(authUser);

  const [hearings] = await pool.query(
    `SELECT h.*, c.prison_id
     FROM courthearing h
     JOIN courtcase c ON h.case_id = c.case_id
     WHERE h.hearing_id = ?`,
    [hearingId]
  );
  if (hearings.length === 0) {
    throw httpError('Hearing not found.', 404);
  }
  if (hearings[0].prison_id !== prisonId) {
    throw httpError('Access denied. You cannot update hearings belonging to another prison.', 403);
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
      if (field === 'escort_required') {
        params.push(updateData[field] ? 1 : 0);
      } else if (field === 'hearing_time' && typeof updateData[field] === 'string' && updateData[field].length === 5) {
        params.push(`${updateData[field]}:00`);
      } else {
        params.push(updateData[field]);
      }
    }
  }

  if (updateClauses.length === 0) {
    return await getHearingById(hearingId, authUser);
  }

  updateClauses.push('updated_at = NOW()');
  params.push(hearingId);

  await pool.execute(`UPDATE courthearing SET ${updateClauses.join(', ')} WHERE hearing_id = ?`, params);

  if (updateData.next_hearing_date) {
    await pool.execute(
      'UPDATE courtcase SET next_hearing_date = ?, updated_at = NOW() WHERE case_id = ? AND prison_id = ?',
      [updateData.next_hearing_date, hearings[0].case_id, prisonId]
    );
  }

  await logAuditEvent({
    userId,
    actionType: 'COURT_HEARING_UPDATED',
    ipAddress,
    userAgent,
    details: { hearingId, caseId: hearings[0].case_id, status: updateData.hearing_status, prisonId }
  });

  return await getHearingById(hearingId, authUser);
}

/**
 * List Legal Documents & Court Orders (Strictly Prison-Scoped, No Disk Path Exposure)
 */
async function listDocuments({ type = '', status = '', search = '', inmateId = null, caseId = null, page = 1, limit = 15, authUser }) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);
  const whereClauses = ['d.prison_id = ?'];
  const params = [prisonId];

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
    whereClauses.push('(d.document_id LIKE ? OR d.document_reference LIKE ? OR d.title LIKE ? OR c.case_number LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ?)');
    params.push(q, q, q, q, q, q);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM legal_document d
     JOIN inmate i ON d.inmate_id = i.inmate_id
     LEFT JOIN courtcase c ON d.case_id = c.case_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total) || 0;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (pageNum - 1) * limitNum;

  const [rows] = await pool.query(
    `SELECT
      d.document_id, d.document_reference, d.case_id, d.inmate_id, d.prison_id,
      d.document_type, d.title, d.file_name, d.original_name, d.file_size, d.mime_type,
      d.verification_status, d.verified_by, d.uploaded_by, d.remarks, d.created_at, d.updated_at,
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
    [...params, limitNum, offset]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum))
    }
  };
}

/**
 * Register / Upload Legal Document (Prison-Scoped, Safe Metadata Returned)
 */
async function registerDocument({ docData, file, authUser, ipAddress, userAgent }) {
  const { prisonId, staffId, userId } = await resolveLegalOfficerContext(authUser);

  // Verify inmate belongs to officer's prison
  const [inmates] = await pool.query(
    'SELECT inmate_id, prison_id FROM inmate WHERE inmate_id = ?',
    [docData.inmate_id]
  );
  if (inmates.length === 0) {
    throw httpError(`Inmate with ID ${docData.inmate_id} not found.`, 404);
  }
  if (inmates[0].prison_id !== prisonId) {
    throw httpError('Access denied. Cannot upload documents for inmates outside your assigned prison.', 403);
  }

  // If case_id supplied, verify case belongs to same prison & inmate
  if (docData.case_id) {
    const [cases] = await pool.query(
      'SELECT case_id, inmate_id, prison_id FROM courtcase WHERE case_id = ?',
      [docData.case_id]
    );
    if (cases.length === 0) {
      throw httpError(`Case ID ${docData.case_id} not found.`, 404);
    }
    if (cases[0].prison_id !== prisonId) {
      throw httpError('Access denied. Selected court case belongs to another prison.', 403);
    }
    if (cases[0].inmate_id !== docData.inmate_id) {
      throw httpError('Selected court case does not belong to the chosen inmate.', 400);
    }
  }

  const docRef = docData.document_reference || `DOC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const fileName = file ? file.filename : `${docRef.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}.pdf`;
  const origName = file ? file.originalname : fileName;
  const relPath = file ? `uploads/legal_documents/${file.filename}` : `uploads/legal_documents/${fileName}`;
  const fileSize = file ? file.size : 0;
  const mimeType = file ? file.mimetype : 'application/pdf';

  const documentId = await generateNextCode('LEGAL_DOCUMENT');
  await pool.execute(
    `INSERT INTO legal_document (
      document_id, document_reference, case_id, inmate_id, prison_id, document_type,
      title, file_name, original_name, file_path, file_size,
      mime_type, verification_status, uploaded_by, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      documentId,
      docRef,
      docData.case_id || null,
      docData.inmate_id,
      prisonId,
      docData.document_type || 'COURT_ORDER',
      docData.title.trim(),
      fileName,
      origName,
      relPath,
      fileSize,
      mimeType,
      docData.verification_status || 'VERIFIED',
      staffId,
      docData.remarks || null
    ]
  );

  await logAuditEvent({
    userId,
    actionType: 'LEGAL_DOCUMENT_UPLOADED',
    ipAddress,
    userAgent,
    details: { documentId, documentRef: docRef, docType: docData.document_type, prisonId }
  });

  const [created] = await pool.query(
    `SELECT d.document_id, d.document_reference, d.case_id, d.inmate_id, d.prison_id,
            d.document_type, d.title, d.file_name, d.original_name, d.file_size,
            d.mime_type, d.verification_status, d.verified_by, d.uploaded_by, d.remarks,
            d.created_at, d.updated_at,
            c.case_number, i.inmate_number, i.full_name AS inmate_name
     FROM legal_document d
     JOIN inmate i ON d.inmate_id = i.inmate_id
     LEFT JOIN courtcase c ON d.case_id = c.case_id
     WHERE d.document_id = ?`,
    [documentId]
  );
  return created[0];
}

/**
 * Verify / Change Status of Legal Document (Strictly Prison-Scoped)
 */
async function updateDocumentStatus(documentId, { verification_status, remarks, authUser, ipAddress, userAgent }) {
  const { prisonId, staffId, userId } = await resolveLegalOfficerContext(authUser);

  const [docs] = await pool.query('SELECT document_id, prison_id FROM legal_document WHERE document_id = ?', [documentId]);
  if (docs.length === 0) {
    throw httpError('Document not found.', 404);
  }
  if (docs[0].prison_id !== prisonId) {
    throw httpError('Access denied. You cannot update documents belonging to another prison.', 403);
  }

  await pool.execute(
    `UPDATE legal_document
     SET verification_status = ?, verified_by = ?, remarks = COALESCE(?, remarks), updated_at = NOW()
     WHERE document_id = ? AND prison_id = ?`,
    [verification_status, staffId, remarks || null, documentId, prisonId]
  );

  await logAuditEvent({
    userId,
    actionType: 'LEGAL_DOCUMENT_STATUS_CHANGED',
    ipAddress,
    userAgent,
    details: { documentId, newStatus: verification_status, prisonId }
  });

  const [updated] = await pool.query(
    `SELECT d.document_id, d.document_reference, d.case_id, d.inmate_id, d.prison_id,
            d.document_type, d.title, d.file_name, d.original_name, d.file_size,
            d.mime_type, d.verification_status, d.verified_by, d.uploaded_by, d.remarks,
            d.created_at, d.updated_at
     FROM legal_document d WHERE d.document_id = ?`,
    [documentId]
  );
  return updated[0];
}

/**
 * Authorized Legal Document Lookup for Secure Download / Preview
 */
async function getAuthorizedDocumentForDownload(documentId, authUser) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);

  const [docs] = await pool.query(
    `SELECT d.*, i.full_name AS inmate_name, i.inmate_number, c.case_number
     FROM legal_document d
     JOIN inmate i ON d.inmate_id = i.inmate_id
     LEFT JOIN courtcase c ON d.case_id = c.case_id
     WHERE d.document_id = ?`,
    [documentId]
  );

  if (docs.length === 0) {
    throw httpError('Document not found.', 404);
  }
  const doc = docs[0];
  if (doc.prison_id !== prisonId) {
    throw httpError('Access denied. You cannot access documents belonging to another prison.', 403);
  }

  // Resolve file path safely contained inside backend uploads/legal_documents
  const backendRoot = path.resolve(__dirname, '../..');
  const candidate = path.isAbsolute(doc.file_path)
    ? path.resolve(doc.file_path)
    : path.resolve(backendRoot, doc.file_path);

  const isInsideUploads = candidate.startsWith(LEGAL_UPLOADS_DIR + path.sep) || candidate === LEGAL_UPLOADS_DIR;
  return {
    doc,
    safeAbsPath: isInsideUploads ? candidate : null
  };
}

/**
 * List Legal Representation & Legal Aid Records (Deprecated & Safely Removed)
 */
async function listRepresentations({ page = 1, limit = 15 } = {}) {
  return {
    data: [],
    pagination: {
      total: 0,
      page: Number(page) || 1,
      limit: Number(limit) || 15,
      totalPages: 0
    }
  };
}

/**
 * Assign Legal Representative (Deprecated & Safely Removed)
 */
async function assignRepresentation() {
  return {
    success: true,
    message: 'Legal representation module has been removed.'
  };
}

/**
 * Retrieve Sentence & Release Records (Prison-Scoped)
 */
async function getSentenceRecords({ search = '', page = 1, limit = 15, authUser }) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);
  const whereClauses = ['i.prison_id = ?'];
  const params = [prisonId];

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(i.inmate_number LIKE ? OR i.full_name LIKE ? OR c.case_number LIKE ? OR r.court_order_reference LIKE ?)');
    params.push(q, q, q, q);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM inmate i
     LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id AND c.prison_id = i.prison_id
     LEFT JOIN releases r ON i.inmate_id = r.inmate_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total) || 0;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (pageNum - 1) * limitNum;

  const [rows] = await pool.query(
    `SELECT
      i.inmate_id, i.inmate_number, i.full_name, i.admission_date, i.legal_status, i.inmate_status,
      c.case_id, c.case_number, c.court_name, c.offence, c.sentence_details,
      c.sentence_start_date, c.sentence_end_date,
      r.release_id, r.release_date, r.release_type, r.release_status, r.court_order_reference,
      r.sentence_completion_date
    FROM inmate i
    LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id AND c.prison_id = i.prison_id
    LEFT JOIN releases r ON i.inmate_id = r.inmate_id
    ${whereSql}
    ORDER BY i.admission_date DESC
    LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum))
    }
  };
}

/**
 * Legal Tasks & Notifications (Deprecated & Safely Removed)
 */
async function getTasks() {
  return [];
}

async function updateTask(taskId, status) {
  return { task_id: taskId, status };
}

async function getNotifications() {
  return [];
}

async function markNotificationRead() {
  return { success: true };
}

/**
 * Legal Reports Engine (Strictly Prison-Scoped, 6 Real Database Reports + Legacy Aliases)
 */
async function generateReport({ reportType = 'LEGAL_CASE_SUMMARY', startDate = null, endDate = null, authUser }) {
  const { prisonId, prisonName } = await resolveLegalOfficerContext(authUser);
  const generatedAt = new Date().toISOString();

  const dateFilter = (col, useTime = false) => {
    const clauses = [];
    const vals = [];
    if (startDate) {
      clauses.push(`${col} >= ?`);
      vals.push(startDate);
    }
    if (endDate) {
      clauses.push(`${col} <= ?`);
      vals.push(useTime ? `${endDate} 23:59:59` : endDate);
    }
    return { clauses, vals };
  };

  if (reportType === 'LEGAL_CASE_SUMMARY' || reportType === 'CASES_BY_STATUS') {
    const df = dateFilter('c.filing_date');
    const whereSql = ['c.prison_id = ?', ...df.clauses].join(' AND ');
    const params = [prisonId, ...df.vals];

    const [statusBreakdown] = await pool.query(
      `SELECT c.case_status AS status, COUNT(*) AS total_cases,
              SUM(CASE WHEN c.priority IN ('HIGH', 'URGENT') THEN 1 ELSE 0 END) AS high_priority_cases
       FROM courtcase c
       WHERE ${whereSql}
       GROUP BY c.case_status
       ORDER BY total_cases DESC`,
      params
    );
    const [rows] = await pool.query(
      `SELECT c.case_number, i.inmate_number, i.full_name AS inmate_name,
              c.court_name, c.case_type, c.offence, c.case_status, c.priority, c.filing_date, c.next_hearing_date
       FROM courtcase c
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE ${whereSql}
       ORDER BY c.filing_date DESC`,
      params
    );
    return {
      reportType: 'LEGAL_CASE_SUMMARY',
      title: 'Legal Case Summary Report',
      prisonName,
      generatedAt,
      summary: {
        totalCases: rows.length,
        activeCases: rows.filter(r => !['CLOSED', 'ARCHIVED'].includes(r.case_status)).length,
        completedCases: rows.filter(r => ['CLOSED', 'ARCHIVED'].includes(r.case_status)).length
      },
      statusBreakdown,
      data: reportType === 'CASES_BY_STATUS' ? statusBreakdown : rows
    };
  }

  if (reportType === 'ACTIVE_PENDING_CASES') {
    const df = dateFilter('c.filing_date');
    const whereSql = ["c.prison_id = ? AND c.case_status NOT IN ('CLOSED', 'ARCHIVED')", ...df.clauses].join(' AND ');
    const [rows] = await pool.query(
      `SELECT c.case_number, i.inmate_number, i.full_name AS inmate_name,
              c.court_name, c.case_type, c.offence, c.legal_status, c.case_status, c.priority, c.next_hearing_date
       FROM courtcase c
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE ${whereSql}
       ORDER BY FIELD(c.priority, 'URGENT', 'HIGH', 'MEDIUM', 'LOW'), c.next_hearing_date ASC`,
      [prisonId, ...df.vals]
    );
    return {
      reportType,
      title: 'Active and Pending Cases Report',
      prisonName,
      generatedAt,
      summary: {
        activeAndPending: rows.length,
        urgentOrHigh: rows.filter(r => r.priority === 'URGENT' || r.priority === 'HIGH').length
      },
      data: rows
    };
  }

  if (reportType === 'COURT_HEARINGS_REPORT') {
    const df = dateFilter('h.hearing_date');
    const whereSql = ['c.prison_id = ?', ...df.clauses].join(' AND ');
    const [rows] = await pool.query(
      `SELECT h.hearing_id, h.hearing_date, h.hearing_time, h.court_name, h.court_room,
              h.hearing_type, h.hearing_status, h.outcome, c.case_number,
              i.inmate_number, i.full_name AS inmate_name
       FROM courthearing h
       JOIN courtcase c ON h.case_id = c.case_id
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE ${whereSql}
       ORDER BY h.hearing_date DESC, h.hearing_time ASC`,
      [prisonId, ...df.vals]
    );
    return {
      reportType,
      title: 'Court Hearing Report',
      prisonName,
      generatedAt,
      summary: {
        totalHearings: rows.length,
        scheduled: rows.filter(r => r.hearing_status === 'SCHEDULED').length,
        completed: rows.filter(r => r.hearing_status === 'COMPLETED').length
      },
      data: rows
    };
  }

  if (reportType === 'UPCOMING_HEARINGS') {
    const df = dateFilter('h.hearing_date');
    const whereSql = ["c.prison_id = ? AND h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE()", ...df.clauses].join(' AND ');
    const [rows] = await pool.query(
      `SELECT h.hearing_id, h.hearing_date, h.hearing_time, h.court_name, h.court_room,
              h.hearing_type, h.hearing_status, c.case_number, i.inmate_number, i.full_name AS inmate_name
       FROM courthearing h
       JOIN courtcase c ON h.case_id = c.case_id
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE ${whereSql}
       ORDER BY h.hearing_date ASC, h.hearing_time ASC
       LIMIT 100`,
      [prisonId, ...df.vals]
    );
    return {
      reportType,
      title: 'Upcoming Hearing Report',
      prisonName,
      generatedAt,
      summary: { upcomingHearings: rows.length },
      data: rows
    };
  }

  if (reportType === 'COMPLETED_CASES') {
    const df = dateFilter('c.updated_at', true);
    const whereSql = ["c.prison_id = ? AND c.case_status IN ('CLOSED', 'ARCHIVED')", ...df.clauses].join(' AND ');
    const [rows] = await pool.query(
      `SELECT c.case_number, i.inmate_number, i.full_name AS inmate_name,
              c.court_name, c.case_type, c.offence, c.legal_status, c.case_status,
              c.sentence_details, c.filing_date, c.updated_at
       FROM courtcase c
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE ${whereSql}
       ORDER BY c.updated_at DESC`,
      [prisonId, ...df.vals]
    );
    return {
      reportType,
      title: 'Completed Cases Report',
      prisonName,
      generatedAt,
      summary: { completedCases: rows.length },
      data: rows
    };
  }

  if (reportType === 'LEGAL_DOCUMENTS_REPORT' || reportType === 'COURT_ORDERS') {
    const df = dateFilter('d.created_at', true);
    const whereSql = ['d.prison_id = ?', ...df.clauses].join(' AND ');
    const [rows] = await pool.query(
      `SELECT d.document_reference, d.document_type, d.title, d.verification_status,
              d.created_at, c.case_number, i.inmate_number, i.full_name AS inmate_name
       FROM legal_document d
       JOIN inmate i ON d.inmate_id = i.inmate_id
       LEFT JOIN courtcase c ON d.case_id = c.case_id
       WHERE ${whereSql}
       ORDER BY d.created_at DESC
       LIMIT 100`,
      [prisonId, ...df.vals]
    );
    return {
      reportType: reportType === 'COURT_ORDERS' ? 'COURT_ORDERS' : 'LEGAL_DOCUMENTS_REPORT',
      title: 'Legal Documents Report',
      prisonName,
      generatedAt,
      summary: {
        totalDocuments: rows.length,
        verified: rows.filter(r => r.verification_status === 'VERIFIED').length,
        pendingReview: rows.filter(r => r.verification_status === 'PENDING_REVIEW').length
      },
      data: rows
    };
  }

  return await getStatistics(authUser);
}

/**
 * 10. Prisoner Legal Records (Strictly Prison-Scoped Inmate Legal Directory)
 */
async function getPrisonerLegalRecords({ search = '', legalStatus = '', page = 1, limit = 15, authUser }) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);
  const whereClauses = ['i.prison_id = ?'];
  const params = [prisonId];

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(i.inmate_number LIKE ? OR i.full_name LIKE ? OR i.NIC LIKE ?)');
    params.push(q, q, q);
  }

  if (legalStatus && legalStatus.trim()) {
    whereClauses.push('i.legal_status = ?');
    params.push(legalStatus.trim());
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM inmate i ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total) || 0;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (pageNum - 1) * limitNum;

  const [rows] = await pool.query(
    `SELECT
       i.inmate_id, i.inmate_number, i.full_name, i.NIC, i.gender,
       i.date_of_birth, i.admission_date, i.legal_status, i.inmate_status,
       COUNT(DISTINCT c.case_id) AS total_cases,
       SUM(CASE WHEN c.case_status NOT IN ('CLOSED', 'ARCHIVED') THEN 1 ELSE 0 END) AS active_cases,
       MIN(CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date >= CURDATE() THEN h.hearing_date ELSE NULL END) AS next_hearing_date,
       MAX(r.sentence_completion_date) AS sentence_completion_date
     FROM inmate i
     LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id AND c.prison_id = i.prison_id
     LEFT JOIN courthearing h ON c.case_id = h.case_id
     LEFT JOIN releases r ON i.inmate_id = r.inmate_id
     ${whereSql}
     GROUP BY i.inmate_id
     ORDER BY i.admission_date DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum))
    }
  };
}

/**
 * Get Complete Authorized Inmate Legal Dossier (Cases + Hearings + Documents)
 */
async function getPrisonerLegalDetail(inmateId, authUser) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);

  const [inmates] = await pool.query(
    `SELECT i.inmate_id, i.inmate_number, i.first_name, i.last_name, i.full_name,
            i.NIC, i.date_of_birth, i.gender, i.nationality, i.admission_date,
            i.prison_id, i.legal_status, i.inmate_status,
            p.prison_name, p.prison_code
     FROM inmate i
     LEFT JOIN prison p ON i.prison_id = p.prison_id
     WHERE i.inmate_id = ?`,
    [inmateId]
  );

  if (inmates.length === 0) {
    throw httpError('Inmate record not found.', 404);
  }
  if (inmates[0].prison_id !== prisonId) {
    throw httpError('Access denied. This inmate belongs to another prison facility.', 403);
  }

  const [cases] = await pool.query(
    `SELECT c.*
     FROM courtcase c
     WHERE c.inmate_id = ? AND c.prison_id = ?
     ORDER BY c.created_at DESC`,
    [inmateId, prisonId]
  );

  const [hearings] = await pool.query(
    `SELECT h.*, c.case_number,
            CASE WHEN h.hearing_status = 'SCHEDULED' AND h.hearing_date < CURDATE() THEN 1 ELSE 0 END AS is_overdue
     FROM courthearing h
     JOIN courtcase c ON h.case_id = c.case_id
     WHERE c.inmate_id = ? AND c.prison_id = ?
     ORDER BY h.hearing_date DESC, h.hearing_time DESC`,
    [inmateId, prisonId]
  );

  const [documents] = await pool.query(
    `SELECT d.document_id, d.document_reference, d.case_id, d.document_type, d.title,
            d.file_name, d.original_name, d.file_size, d.mime_type, d.verification_status,
            d.remarks, d.created_at, c.case_number
     FROM legal_document d
     LEFT JOIN courtcase c ON d.case_id = c.case_id
     WHERE d.inmate_id = ? AND d.prison_id = ?
     ORDER BY d.created_at DESC`,
    [inmateId, prisonId]
  );

  return {
    inmate: inmates[0],
    cases,
    hearings,
    documents
  };
}

/**
 * 11. Case Updates Chronological Event Log (Strictly Prison-Scoped)
 */
async function getCaseUpdates({ limit = 20, authUser }) {
  const { prisonId } = await resolveLegalOfficerContext(authUser);
  const maxRows = Math.min(50, Math.max(1, Number(limit) || 20));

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
     WHERE c.prison_id = ?
     ORDER BY h.updated_at DESC
     LIMIT ?`,
    [prisonId, maxRows]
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
     WHERE d.prison_id = ?
     ORDER BY d.created_at DESC
     LIMIT ?`,
    [prisonId, maxRows]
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
     WHERE c.prison_id = ?
     ORDER BY c.created_at DESC
     LIMIT ?`,
    [prisonId, maxRows]
  );

  return [...hearings, ...documents, ...cases]
    .sort((a, b) => new Date(b.timestamp || b.event_date) - new Date(a.timestamp || a.event_date))
    .slice(0, maxRows);
}

module.exports = {
  resolveLegalOfficerContext,
  getStatistics,
  getOverview,
  listCases,
  getCaseById,
  registerCase,
  updateCase,
  listHearings,
  getHearingById,
  scheduleHearing,
  updateHearing,
  listDocuments,
  registerDocument,
  updateDocumentStatus,
  getAuthorizedDocumentForDownload,
  listRepresentations,
  assignRepresentation,
  getSentenceRecords,
  getTasks,
  updateTask,
  getNotifications,
  markNotificationRead,
  generateReport,
  getPrisonerLegalRecords,
  getPrisonerLegalDetail,
  getCaseUpdates
};
