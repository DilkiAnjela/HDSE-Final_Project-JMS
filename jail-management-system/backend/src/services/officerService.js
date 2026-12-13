const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');
const AppError = require('../utils/AppError');

/**
 * Resolves the operational prison_id for the logged-in staff member.
 * If user is SYSTEM_ADMIN or has no prison assigned, defaults to primary prison (1).
 */
async function resolveOfficerPrisonId(staffId) {
  if (!staffId) return 'PRN001';
  const [rows] = await pool.query(
    'SELECT prison_id FROM staff WHERE staff_id = ?',
    [staffId]
  );
  return (rows[0] && rows[0].prison_id) ? rows[0].prison_id : 'PRN001';
}

/**
 * 1. Operational Statistics Cards (Real MySQL aggregates)
 */
async function getOfficerStatistics(staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  // 1. Total Active Prisoners
  const [inmateRows] = await pool.query(
    `SELECT COUNT(*) AS totalPrisoners
     FROM inmate
     WHERE inmate_status = 'ACTIVE' AND (
       inmate_id IN (SELECT inmate_id FROM cell_assignment ca JOIN cell c ON ca.cell_id = c.cell_id WHERE c.prison_id = ? AND ca.status = 'ACTIVE')
       OR prison_id = ?
     )`,
    [prisonId, prisonId]
  );

  // 2. New Admissions Today
  const [admRows] = await pool.query(
    `SELECT COUNT(*) AS newAdmissionsToday
     FROM admission
     WHERE prison_id = ? AND DATE(admission_date) = CURDATE()`,
    [prisonId]
  );

  // 3. Released Prisoners Today
  const [relRows] = await pool.query(
    `SELECT COUNT(*) AS releasesToday
     FROM releases r
     JOIN inmate i ON r.inmate_id = i.inmate_id
     WHERE (r.prison_id = ? OR i.prison_id = ?) AND DATE(r.release_date) = CURDATE()`,
    [prisonId, prisonId]
  );

  // 4. Available Cells Capacity
  const [cellRows] = await pool.query(
    `SELECT 
       COALESCE(SUM(capacity), 0) AS totalCapacity,
       COUNT(cell_id) AS totalCells,
       SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END) AS availableCells
     FROM cell
     WHERE prison_id = ?`,
    [prisonId]
  );

  const [activeOccupancy] = await pool.query(
    `SELECT COUNT(*) AS occupiedBeds
     FROM cell_assignment ca
     JOIN cell c ON ca.cell_id = c.cell_id
     WHERE c.prison_id = ? AND ca.status = 'ACTIVE'`,
    [prisonId]
  );

  const availableBeds = Math.max(0, (cellRows[0]?.totalCapacity || 0) - (activeOccupancy[0]?.occupiedBeds || 0));

  // 5. Pending Transfers
  const [transferRows] = await pool.query(
    `SELECT COUNT(*) AS pendingTransfers
     FROM prison_transfer
     WHERE (from_prison_id = ? OR to_prison_id = ?) AND transfer_status = 'PENDING'`,
    [prisonId, prisonId]
  );

  // 6. Today's Registered Visitors
  const [visitorRows] = await pool.query(
    `SELECT COUNT(*) AS todayVisitors
     FROM visit v
     JOIN inmate i ON v.inmate_id = i.inmate_id
     WHERE (v.prison_id = ? OR i.prison_id = ?)
       AND DATE(v.visit_date) = CURDATE()
       AND v.visit_status NOT IN ('CANCELLED', 'REJECTED')`,
    [prisonId, prisonId]
  );

  // 7. Active Unresolved Incidents
  const [incidentRows] = await pool.query(
    `SELECT COUNT(*) AS activeIncidents
     FROM incident
     WHERE (prison_id = ? OR prison_id IS NULL)
       AND incident_status NOT IN ('RESOLVED', 'CLOSED')`,
    [prisonId]
  );

  // 8. Pending Tasks (removed entity, return 0)
  const pendingTasks = 0;

  return {
    totalPrisoners: Number(inmateRows[0]?.totalPrisoners || 0),
    newAdmissionsToday: Number(admRows[0]?.newAdmissionsToday || 0),
    releasesToday: Number(relRows[0]?.releasesToday || 0),
    availableCells: Number(cellRows[0]?.availableCells || 0),
    availableCapacity: Number(availableBeds || 0),
    totalCells: Number(cellRows[0]?.totalCells || 0),
    pendingTransfers: Number(transferRows[0]?.pendingTransfers || 0),
    todayVisitors: Number(visitorRows[0]?.todayVisitors || 0),
    activeIncidents: Number(incidentRows[0]?.activeIncidents || 0),
    pendingTasks: 0
  };
}

/**
 * 2. Institutional Overview & Recent Operations Feed
 */
async function getOfficerOverview(staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  // Institutional Info
  const [prisonRows] = await pool.query(
    `SELECT prison_id, prison_code, prison_name, prison_type, address, district, capacity, status
     FROM prison
     WHERE prison_id = ?`,
    [prisonId]
  );
  const institution = prisonRows[0] || {
    prison_id: prisonId,
    prison_code: 'PRIS-WEL-01',
    prison_name: 'Welikada Maximum Security Prison',
    prison_type: 'Maximum Security',
    district: 'Colombo',
    status: 'ACTIVE'
  };
  const authorizedPrisons = prisonRows.filter(p => p.status === 'ACTIVE');

  // Officer Shift Determination based on current time
  const currentHour = new Date().getHours();
  let shift = 'MORNING';
  if (currentHour >= 14 && currentHour < 22) {
    shift = 'AFTERNOON';
  } else if (currentHour >= 22 || currentHour < 6) {
    shift = 'NIGHT';
  }

  // A. Recent Admissions (5)
  const [recentAdmissions] = await pool.query(
    `SELECT 
       a.admission_id, a.admission_number, a.admission_date, a.admission_time,
       a.admission_type, a.legal_status, a.court_name, a.case_number, a.remarks,
       i.inmate_id, i.inmate_number, i.full_name AS inmate_name, i.gender,
       c.block, c.cell_number
     FROM admission a
     JOIN inmate i ON a.inmate_id = i.inmate_id
     LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE a.prison_id = ?
     ORDER BY a.admission_date DESC, a.admission_time DESC
     LIMIT 5`,
    [prisonId]
  );

  // B. Pending & Recent Transfers (5)
  const [transfers] = await pool.query(
    `SELECT 
       pt.transfer_id, pt.transfer_reference, pt.request_date AS transfer_date, pt.transfer_reason,
       pt.transfer_status, pt.priority, pt.remarks, pt.destination,
       i.inmate_id, i.inmate_number, i.full_name AS inmate_name,
       p_from.prison_name AS from_prison,
       COALESCE(NULLIF(TRIM(pt.destination), ''), p_to.prison_name) AS to_prison,
       COALESCE(NULLIF(TRIM(pt.destination), ''), p_to.prison_name) AS destination_prison_name
     FROM prison_transfer pt
     JOIN inmate i ON pt.inmate_id = i.inmate_id
     LEFT JOIN prison p_from ON pt.from_prison_id = p_from.prison_id
     LEFT JOIN prison p_to ON pt.to_prison_id = p_to.prison_id
     WHERE pt.from_prison_id = ? OR pt.to_prison_id = ?
     ORDER BY pt.transfer_id DESC
     LIMIT 5`,
    [prisonId, prisonId]
  );

  // C. Recent Incidents (5)
  const [recentIncidents] = await pool.query(
    `SELECT 
       inc.incident_id, inc.incident_type, inc.incident_date, inc.incident_time,
       inc.location, inc.description, inc.severity, inc.incident_status,
       inc.action_taken, inc.remarks,
       i.inmate_id, i.inmate_number, i.full_name AS inmate_name
     FROM incident inc
     LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
     WHERE inc.prison_id = ? OR inc.prison_id IS NULL
     ORDER BY inc.incident_date DESC, inc.incident_time DESC
     LIMIT 5`,
    [prisonId]
  );

  // D. Recent Prisoner Activities (Unified event feed)
  const [recentVisits] = await pool.query(
    `SELECT 
       v.visit_id, v.visit_type,
       DATE_FORMAT(v.visit_date, '%Y-%m-%d') AS visit_date,
       TIME_FORMAT(v.visit_time, '%H:%i:%s') AS visit_time,
       v.visitor_pass_number, v.visit_status,
       v.check_in_time, v.check_out_time,
       vis.visitor_number, vis.full_name AS visitor_name, vis.relationship_to_inmate,
       i.inmate_number, i.full_name AS inmate_name,
       p.prison_name
     FROM visit v
     JOIN visitor vis ON v.visitor_id = vis.visitor_id
     JOIN inmate i ON v.inmate_id = i.inmate_id
     LEFT JOIN prison p ON v.prison_id = p.prison_id
     WHERE v.prison_id = ? OR i.prison_id = ?
     ORDER BY v.visit_date DESC, v.visit_time DESC, v.visit_id DESC
     LIMIT 5`,
    [prisonId, prisonId]
  );

  return {
    institution,
    authorizedPrisons,
    currentShift: shift,
    recentAdmissions,
    pendingTransfers: transfers,
    recentIncidents,
    recentVisits
  };
}

/**
 * 3. Prisoners Directory (Search, Filter, Paginate)
 */
async function listPrisoners({
  staffId,
  search = '',
  status = '',
  category = '',
  block = '',
  page = 1,
  limit = 10
}) {
  const prisonId = await resolveOfficerPrisonId(staffId);
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * pageSize;

  let whereClauses = ['(i.prison_id = ? OR c.prison_id = ?)'];
  const params = [prisonId, prisonId];

  if (search && search.trim()) {
    whereClauses.push('(i.inmate_number LIKE ? OR i.full_name LIKE ? OR i.NIC LIKE ?)');
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  if (status && status.trim()) {
    whereClauses.push('i.inmate_status = ?');
    params.push(status.trim());
  }

  if (category && category.trim()) {
    whereClauses.push('i.legal_status = ?');
    params.push(category.trim());
  }

  if (block && block.trim()) {
    whereClauses.push('c.block = ?');
    params.push(block.trim());
  }

  const whereSql = whereClauses.join(' AND ');

  // Count
  const [countResult] = await pool.query(
    `SELECT COUNT(DISTINCT i.inmate_id) AS total
     FROM inmate i
     LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE ${whereSql}`,
    params
  );
  const total = countResult[0]?.total || 0;

  // Data
  const [inmates] = await pool.query(
    `SELECT 
       i.inmate_id, i.inmate_number, i.first_name, i.last_name, i.full_name,
       i.NIC, i.date_of_birth, i.gender, i.nationality, i.photo, i.admission_date,
       i.legal_status, i.inmate_status, i.next_of_kin_name, i.next_of_kin_relationship,
       i.next_of_kin_phone,
       c.cell_id, c.block, c.floor, c.cell_number, c.cell_type, c.security_level
     FROM inmate i
     LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE ${whereSql}
     ORDER BY i.inmate_id DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    data: inmates,
    pagination: {
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

/**
 * 4. Inmate Single Detail Record
 */
async function getPrisonerById(inmateId, staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  const [inmateRows] = await pool.query(
    `SELECT 
       i.*,
       c.cell_id, c.block, c.floor, c.cell_number, c.cell_type, c.security_level AS cell_security,
       p.prison_name, p.prison_code
     FROM inmate i
     LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     LEFT JOIN prison p ON i.prison_id = p.prison_id
     WHERE i.inmate_id = ? AND (i.prison_id = ? OR c.prison_id = ?)`,
    [inmateId, prisonId, prisonId]
  );

  if (inmateRows.length === 0) return null;
  const inmate = inmateRows[0];

  // Fetch admission history
  const [admissions] = await pool.query(
    `SELECT admission_id, admission_number, admission_date, admission_time, admission_type,
            legal_status, committing_authority, court_name, case_number,
            court_order_reference, court_order_date, sentence_details, remarks
     FROM admission
     WHERE inmate_id = ?
     ORDER BY admission_date DESC, admission_time DESC`,
    [inmateId]
  );

  // Fetch transfer history (joined with prison names and requesting staff name, newest first)
  const [transfers] = await pool.query(
    `SELECT
       pt.transfer_id,
       pt.transfer_reference,
       pt.inmate_id,
       pt.from_prison_id,
       pt.to_prison_id,
       pt.destination,
       DATE_FORMAT(pt.request_date, '%Y-%m-%d') AS request_date,
       DATE_FORMAT(pt.request_date, '%Y-%m-%d') AS transfer_date,
       DATE_FORMAT(pt.scheduled_date, '%Y-%m-%d') AS scheduled_date,
       pt.transfer_reason,
       pt.requested_by,
       pt.transfer_status,
       pt.priority,
       pt.remarks,
       DATE_FORMAT(pt.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
       DATE_FORMAT(pt.updated_at, '%Y-%m-%d %H:%i:%s') AS updated_at,
       pf.prison_name AS from_prison,
       pf.prison_code AS from_prison_code,
       COALESCE(NULLIF(TRIM(pt.destination), ''), pto.prison_name) AS to_prison,
       COALESCE(NULLIF(TRIM(pt.destination), ''), pto.prison_name) AS destination_prison,
       COALESCE(NULLIF(TRIM(pt.destination), ''), pto.prison_name) AS destination_prison_name,
       pto.prison_code AS to_prison_code,
       s.full_name AS requested_by_name,
       s.staff_number AS requested_by_staff_number,
       s.designation AS requested_by_designation
     FROM prison_transfer pt
     LEFT JOIN prison pf ON pt.from_prison_id = pf.prison_id
     LEFT JOIN prison pto ON pt.to_prison_id = pto.prison_id
     LEFT JOIN staff s ON pt.requested_by = s.staff_id
     WHERE pt.inmate_id = ?
     ORDER BY pt.request_date DESC, pt.created_at DESC, pt.transfer_id DESC`,
    [inmateId]
  );

  // Fetch incident history
  const [incidents] = await pool.query(
    `SELECT incident_id, incident_type, incident_date, incident_time, location,
            description, severity, action_taken, incident_status
     FROM incident
     WHERE inmate_id = ?
     ORDER BY incident_date DESC`,
    [inmateId]
  );

  return {
    ...inmate,
    admissions,
    transfers,
    incidents
  };
}

/**
 * 5. Register New Prisoner / Quick Admission
 * Atomically populates inmate, admission, and optional cell_assignment tables.
 */
async function registerPrisoner({ prisonerData, staffUser, ipAddress, userAgent }) {
  const authorizedPrisonId = await resolveOfficerPrisonId(staffUser.staffId);
  const requestedPrisonId = prisonerData.prison_id ? String(prisonerData.prison_id).trim() : authorizedPrisonId;

  if (requestedPrisonId !== authorizedPrisonId) {
    throw AppError.forbidden('You are only authorized to register inmate admissions for your assigned prison.');
  }

  const prisonId = authorizedPrisonId;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Verify receiving prison is active
    const [prisonRows] = await connection.query(
      'SELECT prison_id, status FROM prison WHERE prison_id = ?',
      [prisonId]
    );
    if (prisonRows.length === 0 || prisonRows[0].status !== 'ACTIVE') {
      throw AppError.badRequest('Assigned prison facility is invalid or inactive.');
    }

    const firstName = prisonerData.first_name.trim();
    const lastName = prisonerData.last_name.trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const nicValue = (prisonerData.NIC || prisonerData.national_id || '').trim() || null;
    const nationality = (prisonerData.nationality || '').trim() || 'Sri Lankan';
    const address = (prisonerData.address || '').trim() || null;
    const legalStatus = prisonerData.legal_status || 'REMAND';
    const admissionDate = (prisonerData.admission_date || '').trim() || new Date().toISOString().split('T')[0];
    const admissionTime = (prisonerData.admission_time || '').trim() || new Date().toTimeString().slice(0, 8);
    const admissionType = (prisonerData.admission_type || '').trim() || 'Remand Prisoner';
    const committingAuthority = (prisonerData.committing_authority || '').trim() || null;
    const courtName = (prisonerData.court_name || '').trim() || null;
    const caseNumber = (prisonerData.case_number || prisonerData.court_case_reference || '').trim() || null;
    const courtOrderReference = (prisonerData.court_order_reference || '').trim() || null;
    const courtOrderDate = (prisonerData.court_order_date || '').trim() || null;
    const sentenceDetails = (
      prisonerData.sentence_details ||
      prisonerData.offense ||
      prisonerData.offence ||
      prisonerData.reason_for_detention ||
      ''
    ).trim() || null;
    const remarks = (prisonerData.remarks || '').trim() || null;

    const nextOfKinName = (prisonerData.next_of_kin_name || '').trim() || null;
    const nextOfKinRelationship = (prisonerData.next_of_kin_relationship || '').trim() || null;
    const nextOfKinNIC = (prisonerData.next_of_kin_NIC || '').trim() || null;
    const nextOfKinAddress = (prisonerData.next_of_kin_address || '').trim() || null;
    const nextOfKinPhone = (prisonerData.next_of_kin_phone || '').trim() || null;
    const nextOfKinStatus = nextOfKinName ? 'ACTIVE' : null;

    // 1. Validate optional cell assignment with row lock before inserting/updating
    const selectedCellId = prisonerData.cell_id ? String(prisonerData.cell_id).trim() : null;
    let cellToMarkFull = false;

    if (selectedCellId) {
      const [cellRows] = await connection.query(
        'SELECT cell_id, prison_id, cell_number, capacity, status FROM cell WHERE cell_id = ? FOR UPDATE',
        [selectedCellId]
      );
      if (cellRows.length === 0) {
        throw AppError.badRequest('Selected cell does not exist.');
      }
      const targetCell = cellRows[0];
      if (targetCell.prison_id !== prisonId) {
        throw AppError.badRequest('Selected cell does not belong to the receiving prison.');
      }
      if (targetCell.status !== 'AVAILABLE') {
        throw AppError.badRequest(`Cell ${targetCell.cell_number} is currently ${targetCell.status} and cannot accept new admissions.`);
      }

      const [occRows] = await connection.query(
        `SELECT COUNT(*) AS occupied FROM cell_assignment WHERE cell_id = ? AND status = 'ACTIVE' FOR UPDATE`,
        [selectedCellId]
      );
      const currentOccupied = Number(occRows[0]?.occupied || 0);
      if (currentOccupied >= Number(targetCell.capacity)) {
        throw AppError.badRequest(`Cell ${targetCell.cell_number} has reached its maximum capacity (${targetCell.capacity}).`);
      }
      if (currentOccupied + 1 >= Number(targetCell.capacity)) {
        cellToMarkFull = true;
      }
    }

    // 2. Duplicate NIC check & readmission linking
    let inmateId;
    let inmateNumber;
    let isReadmission = false;
    let savedPhoto = prisonerData.photo || null;

    if (nicValue) {
      const [existingRows] = await connection.query(
        'SELECT inmate_id, inmate_number, full_name, inmate_status, photo FROM inmate WHERE NIC = ? FOR UPDATE',
        [nicValue]
      );
      if (existingRows.length > 0) {
        const existing = existingRows[0];
        if (existing.inmate_status === 'ACTIVE') {
          throw AppError.conflict(
            `An active inmate record with NIC "${nicValue}" already exists (${existing.inmate_number} - ${existing.full_name}).`
          );
        }
        // Link new admission to previously released inmate instead of creating duplicate profile
        isReadmission = true;
        inmateId = existing.inmate_id;
        inmateNumber = existing.inmate_number;
        savedPhoto = prisonerData.photo || existing.photo || null;
      }
    }

    if (isReadmission) {
      await connection.execute(
        `UPDATE inmate
         SET first_name = ?, last_name = ?, full_name = ?, date_of_birth = ?, gender = ?,
             nationality = ?, address = COALESCE(?, address), photo = ?, admission_date = ?,
             prison_id = ?, cell_id = ?, legal_status = ?, inmate_status = 'ACTIVE',
             next_of_kin_name = COALESCE(?, next_of_kin_name),
             next_of_kin_relationship = COALESCE(?, next_of_kin_relationship),
             next_of_kin_NIC = COALESCE(?, next_of_kin_NIC),
             next_of_kin_address = COALESCE(?, next_of_kin_address),
             next_of_kin_phone = COALESCE(?, next_of_kin_phone),
             next_of_kin_status = COALESCE(?, next_of_kin_status)
         WHERE inmate_id = ?`,
        [
          firstName, lastName, fullName, prisonerData.date_of_birth, prisonerData.gender || 'MALE',
          nationality, address, savedPhoto, admissionDate,
          prisonId, selectedCellId, legalStatus,
          nextOfKinName, nextOfKinRelationship, nextOfKinNIC, nextOfKinAddress, nextOfKinPhone, nextOfKinStatus,
          inmateId
        ]
      );
    } else {
      inmateId = await generateNextCode('INMATE', connection);
      inmateNumber = (prisonerData.inmate_number || '').trim() || inmateId;

      if (prisonerData.inmate_number) {
        const [dupNum] = await connection.query(
          'SELECT inmate_id FROM inmate WHERE inmate_number = ?',
          [inmateNumber]
        );
        if (dupNum.length > 0) {
          throw AppError.conflict(`Inmate number "${inmateNumber}" is already assigned.`);
        }
      }

      // Insert permanent profile & current placement into inmate table
      await connection.execute(
        `INSERT INTO inmate (
          inmate_id, inmate_number, first_name, last_name, full_name, NIC, date_of_birth,
          gender, nationality, address, photo, admission_date, prison_id, cell_id,
          legal_status, inmate_status,
          next_of_kin_name, next_of_kin_relationship, next_of_kin_NIC,
          next_of_kin_address, next_of_kin_phone, next_of_kin_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, ?, ?)`,
        [
          inmateId,
          inmateNumber,
          firstName,
          lastName,
          fullName,
          nicValue,
          prisonerData.date_of_birth,
          prisonerData.gender || 'MALE',
          nationality,
          address,
          savedPhoto,
          admissionDate,
          prisonId,
          selectedCellId,
          legalStatus,
          nextOfKinName,
          nextOfKinRelationship,
          nextOfKinNIC,
          nextOfKinAddress,
          nextOfKinPhone,
          nextOfKinStatus
        ]
      );
    }

    // 3. Cell Assignment record if cell selected
    let assignmentId = null;
    if (selectedCellId) {
      const [activeCas] = await connection.query(
        `SELECT assignment_id FROM cell_assignment WHERE inmate_id = ? AND status = 'ACTIVE' FOR UPDATE`,
        [inmateId]
      );
      if (activeCas.length > 0) {
        if (!isReadmission) {
          throw AppError.conflict('Inmate already has an active cell assignment.');
        }
        await connection.execute(
          `UPDATE cell_assignment SET status = 'ENDED' WHERE inmate_id = ? AND status = 'ACTIVE'`,
          [inmateId]
        );
      }

      assignmentId = await generateNextCode('CELL_ASSIGNMENT', connection);
      await connection.execute(
        `INSERT INTO cell_assignment (
          assignment_id, inmate_id, cell_id, assigned_date, assigned_by, status, remarks
        ) VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?)`,
        [assignmentId, inmateId, selectedCellId, admissionDate, staffUser.staffId, remarks || 'Initial admission cell allocation']
      );

      if (cellToMarkFull) {
        await connection.execute(
          `UPDATE cell SET status = 'FULL' WHERE cell_id = ?`,
          [selectedCellId]
        );
      }
    }

    // 4. Admission event record
    const admissionId = await generateNextCode('ADMISSION', connection);
    const admNumeric = admissionId.replace(/^ADM/i, '').padStart(4, '0');
    const admissionYear = String(admissionDate).slice(0, 4) || new Date().getFullYear();
    const admissionNumber = `ADM-${admissionYear}-${admNumeric}`;

    await connection.execute(
      `INSERT INTO admission (
        admission_id, inmate_id, prison_id, admission_number, admission_date, admission_time,
        admission_type, legal_status, committing_authority, court_name, case_number,
        court_order_reference, court_order_date, sentence_details, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        admissionId,
        inmateId,
        prisonId,
        admissionNumber,
        admissionDate,
        admissionTime,
        admissionType,
        legalStatus,
        committingAuthority,
        courtName,
        caseNumber,
        courtOrderReference,
        courtOrderDate,
        sentenceDetails,
        remarks
      ]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'PRISONER_ADMITTED',
      ipAddress,
      userAgent,
      details: {
        inmateId,
        inmateNumber,
        admissionId,
        admissionNumber,
        assignmentId,
        fullName,
        prisonId,
        cellId: selectedCellId,
        assignedBy: staffUser.staffId,
        legalStatus,
        isReadmission,
        photo: savedPhoto
      }
    });

    return {
      inmateId,
      inmateNumber,
      fullName,
      photo: savedPhoto,
      admissionId,
      admissionNumber,
      assignmentId,
      prisonId,
      cellId: selectedCellId,
      assignedBy: selectedCellId ? staffUser.staffId : null,
      legalStatus,
      isReadmission
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * 6. Cell Accommodation List (scoped & authorized by officer's prison)
 */
async function listCells(staffId, requestedPrisonId = null) {
  const authorizedPrisonId = await resolveOfficerPrisonId(staffId);
  const prisonId = requestedPrisonId ? String(requestedPrisonId).trim() : authorizedPrisonId;

  if (prisonId !== authorizedPrisonId) {
    throw AppError.forbidden('You are not authorized to access cell records for another prison.');
  }

  const [cells] = await pool.query(
    `SELECT 
       c.cell_id, c.prison_id, p.prison_name, p.prison_code,
       c.block, c.floor, c.cell_number, c.cell_type,
       c.capacity, c.security_level, c.status, c.remarks,
       COUNT(ca.assignment_id) AS currentOccupants,
       GREATEST(0, c.capacity - COUNT(ca.assignment_id)) AS availableCapacity
     FROM cell c
     LEFT JOIN prison p ON c.prison_id = p.prison_id
     LEFT JOIN cell_assignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
     WHERE c.prison_id = ?
     GROUP BY c.cell_id
     ORDER BY c.block, c.cell_number`,
    [prisonId]
  );

  return cells;
}

/**
 * 6b. Get Single Cell Detail Record (authorized by officer's prison)
 */
async function getCellById(cellId, staffId) {
  const authorizedPrisonId = await resolveOfficerPrisonId(staffId);

  const [rows] = await pool.query(
    `SELECT 
       c.cell_id, c.prison_id, p.prison_name, p.prison_code,
       c.block, c.floor, c.cell_number, c.cell_type,
       c.capacity, c.security_level, c.status, c.remarks,
       COUNT(ca.assignment_id) AS currentOccupants,
       GREATEST(0, c.capacity - COUNT(ca.assignment_id)) AS availableCapacity
     FROM cell c
     LEFT JOIN prison p ON c.prison_id = p.prison_id
     LEFT JOIN cell_assignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
     WHERE c.cell_id = ?
     GROUP BY c.cell_id`,
    [cellId]
  );

  if (rows.length === 0) return null;
  const cell = rows[0];
  if (cell.prison_id !== authorizedPrisonId) {
    throw AppError.forbidden('You are not authorized to access cells for another prison.');
  }
  return cell;
}

/**
 * 6c. Create New Cell in Existing cell Table
 */
async function createCell({ cellData, staffUser, ipAddress, userAgent }) {
  const authorizedPrisonId = await resolveOfficerPrisonId(staffUser.staffId);
  const targetPrisonId = cellData.prison_id ? String(cellData.prison_id).trim() : authorizedPrisonId;

  if (targetPrisonId !== authorizedPrisonId) {
    throw AppError.forbidden('You are only authorized to manage cells in your assigned prison.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [prisonRows] = await connection.query(
      'SELECT prison_id, prison_name, prison_code, status FROM prison WHERE prison_id = ?',
      [targetPrisonId]
    );
    if (prisonRows.length === 0 || prisonRows[0].status !== 'ACTIVE') {
      throw AppError.badRequest('Selected prison is invalid or inactive.');
    }

    const block = cellData.block.trim();
    const cellNumber = cellData.cell_number.trim();
    const floor = Number(cellData.floor);
    const capacity = Number(cellData.capacity);
    const cellType = cellData.cell_type.trim();
    const securityLevel = cellData.security_level;
    const status = cellData.status || 'AVAILABLE';
    const remarks = cellData.remarks ? cellData.remarks.trim() : null;

    // Prevent duplicate cell_number within the same prison and block
    const [dupRows] = await connection.query(
      `SELECT cell_id FROM cell
       WHERE prison_id = ? AND LOWER(block) = LOWER(?) AND LOWER(cell_number) = LOWER(?)`,
      [targetPrisonId, block, cellNumber]
    );
    if (dupRows.length > 0) {
      throw AppError.conflict(`Cell "${cellNumber}" already exists in ${block} of this prison.`);
    }

    const cellId = await generateNextCode('CELL', connection);

    await connection.execute(
      `INSERT INTO cell (
        cell_id, prison_id, block, floor, cell_number, cell_type,
        capacity, security_level, status, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cellId, targetPrisonId, block, floor, cellNumber, cellType, capacity, securityLevel, status, remarks]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'CELL_CREATED',
      ipAddress,
      userAgent,
      details: { cellId, prisonId: targetPrisonId, block, floor, cellNumber, cellType, capacity, securityLevel, status }
    });

    return {
      cell_id: cellId,
      prison_id: targetPrisonId,
      prison_name: prisonRows[0].prison_name,
      prison_code: prisonRows[0].prison_code,
      block,
      floor,
      cell_number: cellNumber,
      cell_type: cellType,
      capacity,
      security_level: securityLevel,
      status,
      remarks,
      currentOccupants: 0,
      availableCapacity: capacity
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * 6d. Update Existing Cell Details in cell Table
 */
async function updateCell({ cellId, cellData, staffUser, ipAddress, userAgent }) {
  const authorizedPrisonId = await resolveOfficerPrisonId(staffUser.staffId);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      'SELECT * FROM cell WHERE cell_id = ? FOR UPDATE',
      [cellId]
    );
    if (existingRows.length === 0) {
      throw AppError.notFound('Cell record not found.');
    }
    const existing = existingRows[0];

    if (existing.prison_id !== authorizedPrisonId) {
      throw AppError.forbidden('You are not authorized to edit cells belonging to another prison.');
    }

    const targetPrisonId = cellData.prison_id ? String(cellData.prison_id).trim() : existing.prison_id;
    if (targetPrisonId !== existing.prison_id || targetPrisonId !== authorizedPrisonId) {
      throw AppError.forbidden('You are not authorized to reassign or move cells to another prison.');
    }

    // Active occupancy protection rules
    const [occRows] = await connection.query(
      `SELECT COUNT(*) AS occupied FROM cell_assignment WHERE cell_id = ? AND status = 'ACTIVE' FOR UPDATE`,
      [cellId]
    );
    const currentOccupied = Number(occRows[0]?.occupied || 0);

    if (targetPrisonId !== existing.prison_id && currentOccupied > 0) {
      throw AppError.conflict('Cannot change prison for a cell that currently has active inmate assignments.');
    }

    const block = cellData.block.trim();
    const cellNumber = cellData.cell_number.trim();
    const floor = Number(cellData.floor);
    const capacity = Number(cellData.capacity);
    const cellType = cellData.cell_type.trim();
    const securityLevel = cellData.security_level;
    const status = cellData.status || existing.status;
    const remarks = cellData.remarks !== undefined ? (cellData.remarks ? cellData.remarks.trim() : null) : existing.remarks;

    if (capacity < currentOccupied) {
      throw AppError.conflict(
        `Cannot reduce capacity to ${capacity} because ${currentOccupied} active inmate(s) are currently assigned to this cell.`
      );
    }

    if (currentOccupied > 0 && ['MAINTENANCE', 'UNAVAILABLE'].includes(status)) {
      throw AppError.conflict(
        `Cannot set cell status to ${status} while ${currentOccupied} active inmate(s) are assigned to it.`
      );
    }

    if (currentOccupied >= capacity && status === 'AVAILABLE') {
      throw AppError.badRequest(
        `Cell is at full capacity (${currentOccupied}/${capacity}) and cannot be marked AVAILABLE.`
      );
    }

    // Check duplicate cell_number within prison + block excluding this cell
    const [dupRows] = await connection.query(
      `SELECT cell_id FROM cell
       WHERE prison_id = ? AND LOWER(block) = LOWER(?) AND LOWER(cell_number) = LOWER(?) AND cell_id <> ?`,
      [targetPrisonId, block, cellNumber, cellId]
    );
    if (dupRows.length > 0) {
      throw AppError.conflict(`Cell "${cellNumber}" already exists in ${block} of this prison.`);
    }

    await connection.execute(
      `UPDATE cell
       SET block = ?, floor = ?, cell_number = ?, cell_type = ?,
           capacity = ?, security_level = ?, status = ?, remarks = ?
       WHERE cell_id = ?`,
      [block, floor, cellNumber, cellType, capacity, securityLevel, status, remarks, cellId]
    );

    const [prisonRows] = await connection.query(
      'SELECT prison_name, prison_code FROM prison WHERE prison_id = ?',
      [targetPrisonId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'CELL_UPDATED',
      ipAddress,
      userAgent,
      details: { cellId, prisonId: targetPrisonId, block, floor, cellNumber, cellType, capacity, securityLevel, status }
    });

    return {
      cell_id: cellId,
      prison_id: targetPrisonId,
      prison_name: prisonRows[0]?.prison_name || null,
      prison_code: prisonRows[0]?.prison_code || null,
      block,
      floor,
      cell_number: cellNumber,
      cell_type: cellType,
      capacity,
      security_level: securityLevel,
      status,
      remarks,
      currentOccupants: currentOccupied,
      availableCapacity: Math.max(0, capacity - currentOccupied)
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * 7. Daily Roll Call (Deprecated & Safely Removed)
 */
async function getDailyRollCall({ date, shift } = {}) {
  const targetDate = date || new Date().toISOString().split('T')[0];
  const targetShift = shift || 'MORNING';
  return {
    date: targetDate,
    shift: targetShift,
    summary: { total: 0, present: 0, absent: 0, hospital: 0, court: 0, approvedMovement: 0 },
    records: []
  };
}

/**
 * 8. Submit / Save Daily Roll Call (Deprecated & Safely Removed)
 */
async function saveDailyRollCall() {
  return {
    success: true,
    message: 'Daily roll call module has been removed.'
  };
}

const visitorVisitService = require('./visitorVisitService');

/**
 * 9. Visitor Management (Delegated to dedicated Visitor & Visit Service)
 */
async function listVisitors(filters = {}) {
  return visitorVisitService.listVisitors(filters);
}

async function registerVisitor({ visitData, staffUser, ipAddress, userAgent }) {
  if (visitData?.inmate_id) {
    return visitorVisitService.registerVisitorLegacyCombined({ visitData, staffUser, ipAddress, userAgent });
  }
  return visitorVisitService.createVisitor({ visitorData: visitData, staffUser, ipAddress, userAgent });
}

/**
 * 10. Incident Reporting (List & Submit)
 */
async function listIncidents(staffId, filters = {}) {
  const prisonId = await resolveOfficerPrisonId(staffId);
  const {
    search = '',
    incidentType = '',
    severity = '',
    incidentStatus = '',
    dateFrom = '',
    dateTo = '',
    page = 1,
    limit = 50
  } = filters;

  const where = ['(inc.prison_id = ? OR inc.prison_id IS NULL)'];
  const params = [prisonId];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    where.push('(inc.incident_id LIKE ? OR inc.incident_code LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ? OR inc.location LIKE ?)');
    params.push(term, term, term, term, term);
  }
  if (incidentType && String(incidentType).trim()) {
    where.push('inc.incident_type = ?');
    params.push(String(incidentType).trim());
  }
  if (severity && String(severity).trim()) {
    where.push('inc.severity = ?');
    params.push(String(severity).trim().toUpperCase());
  }
  if (incidentStatus && String(incidentStatus).trim()) {
    where.push('inc.incident_status = ?');
    params.push(String(incidentStatus).trim().toUpperCase());
  }
  if (dateFrom && String(dateFrom).trim()) {
    where.push('inc.incident_date >= ?');
    params.push(String(dateFrom).trim());
  }
  if (dateTo && String(dateTo).trim()) {
    where.push('inc.incident_date <= ?');
    params.push(String(dateTo).trim());
  }

  const whereSql = where.join(' AND ');
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const offset = (pageNum - 1) * pageSize;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM incident inc
     LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
     WHERE ${whereSql}`,
    params
  );

  const [incidents] = await pool.query(
    `SELECT
       inc.incident_id, inc.incident_code, inc.incident_type,
       DATE_FORMAT(inc.incident_date, '%Y-%m-%d') AS incident_date,
       inc.incident_time, inc.prison_id, inc.location, inc.description,
       inc.severity, inc.action_taken, inc.investigation_details,
       inc.incident_status, inc.reported_by, inc.remarks, inc.created_at,
       i.inmate_id, i.inmate_number,
       COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(COALESCE(i.first_name, ''), ' ', COALESCE(i.last_name, ''))) AS inmate_name,
       p.prison_name
     FROM incident inc
     LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
     LEFT JOIN prison p ON inc.prison_id = p.prison_id
     WHERE ${whereSql}
     ORDER BY inc.incident_date DESC, inc.incident_time DESC, inc.incident_id DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  const [[stats]] = await pool.query(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN incident_status IN ('REPORTED', 'INVESTIGATING', 'UNDER_REVIEW') THEN 1 ELSE 0 END) AS open_count,
       SUM(CASE WHEN incident_status = 'INVESTIGATING' THEN 1 ELSE 0 END) AS investigating_count,
       SUM(CASE WHEN incident_status = 'RESOLVED' THEN 1 ELSE 0 END) AS resolved_count,
       SUM(CASE WHEN severity = 'CRITICAL' THEN 1 ELSE 0 END) AS critical_count,
       SUM(CASE WHEN severity = 'HIGH' THEN 1 ELSE 0 END) AS high_count,
       SUM(CASE WHEN severity = 'MEDIUM' THEN 1 ELSE 0 END) AS medium_count,
       SUM(CASE WHEN severity = 'LOW' THEN 1 ELSE 0 END) AS low_count
     FROM incident
     WHERE prison_id = ? OR prison_id IS NULL`,
    [prisonId]
  );

  const [byCategoryRows] = await pool.query(
    `SELECT incident_type, COUNT(*) AS count
     FROM incident
     WHERE prison_id = ? OR prison_id IS NULL
     GROUP BY incident_type
     ORDER BY count DESC`,
    [prisonId]
  );

  return {
    rows: incidents,
    pagination: {
      total: Number(countRow?.total || 0),
      page: pageNum,
      limit: pageSize,
      totalPages: Math.max(1, Math.ceil(Number(countRow?.total || 0) / pageSize))
    },
    statistics: {
      total: Number(stats?.total || 0),
      open: Number(stats?.open_count || 0),
      investigating: Number(stats?.investigating_count || 0),
      resolved: Number(stats?.resolved_count || 0),
      bySeverity: {
        CRITICAL: Number(stats?.critical_count || 0),
        HIGH: Number(stats?.high_count || 0),
        MEDIUM: Number(stats?.medium_count || 0),
        LOW: Number(stats?.low_count || 0)
      },
      byCategory: byCategoryRows.map(r => ({ category: r.incident_type, count: Number(r.count || 0) }))
    }
  };
}

async function getIncidentById(incidentId, staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);
  const [rows] = await pool.query(
    `SELECT
       inc.incident_id, inc.incident_code, inc.incident_type,
       DATE_FORMAT(inc.incident_date, '%Y-%m-%d') AS incident_date,
       inc.incident_time, inc.prison_id, inc.location, inc.description,
       inc.severity, inc.action_taken, inc.investigation_details,
       inc.incident_status, inc.reported_by, inc.remarks, inc.created_at,
       i.inmate_id, i.inmate_number,
       COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(COALESCE(i.first_name, ''), ' ', COALESCE(i.last_name, ''))) AS inmate_name,
       p.prison_name
     FROM incident inc
     LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
     LEFT JOIN prison p ON inc.prison_id = p.prison_id
     WHERE inc.incident_id = ?`,
    [incidentId]
  );
  if (rows.length === 0) {
    throw AppError.notFound('Incident record not found.');
  }
  const inc = rows[0];
  if (inc.prison_id && inc.prison_id !== prisonId) {
    throw AppError.forbidden('Access denied. Incident belongs to another prison facility.');
  }
  return inc;
}

async function createIncident({ incidentData, staffUser, ipAddress, userAgent }) {
  const prisonId = await resolveOfficerPrisonId(staffUser.staffId);
  if (incidentData.inmate_id) {
    const [[inm]] = await pool.query('SELECT inmate_id, prison_id FROM inmate WHERE inmate_id = ?', [incidentData.inmate_id]);
    if (!inm) {
      throw AppError.validation('Selected inmate was not found.', [{ field: 'inmate_id', message: 'Selected inmate does not exist.' }]);
    }
    if (inm.prison_id !== prisonId) {
      throw AppError.forbidden('Selected inmate does not belong to your assigned prison.');
    }
  }

  const incidentId = await generateNextCode('INCIDENT');
  const incidentDate = incidentData.incident_date || null;
  const incidentTime = incidentData.incident_time
    ? (incidentData.incident_time.length === 5 ? `${incidentData.incident_time}:00` : incidentData.incident_time)
    : null;
  const officerNote = `Recorded by ${staffUser.fullName || staffUser.username} (${staffUser.staffNumber || staffUser.staffId})`;
  const remarksVal = incidentData.remarks ? incidentData.remarks.trim() : officerNote;

  await pool.execute(
    `INSERT INTO incident (
      incident_id, incident_code, inmate_id, incident_type, incident_date, incident_time, location,
      description, severity, action_taken, investigation_details, incident_status, remarks, prison_id
    ) VALUES (?, ?, ?, ?, COALESCE(?, CURDATE()), COALESCE(?, CURTIME()), ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      incidentId,
      incidentId,
      incidentData.inmate_id || null,
      incidentData.incident_type.trim(),
      incidentDate,
      incidentTime,
      incidentData.location.trim(),
      incidentData.description.trim(),
      incidentData.severity || 'MEDIUM',
      incidentData.action_taken ? incidentData.action_taken.trim() : null,
      incidentData.investigation_details ? incidentData.investigation_details.trim() : null,
      incidentData.incident_status || 'REPORTED',
      remarksVal,
      prisonId
    ]
  );

  await logAuditEvent({
    userId: staffUser.userId,
    actionType: 'INCIDENT_FILED',
    ipAddress,
    userAgent,
    details: {
      incidentId,
      incidentType: incidentData.incident_type,
      location: incidentData.location,
      severity: incidentData.severity
    }
  });

  const created = await getIncidentById(incidentId, staffUser.staffId);
  return {
    ...created,
    incidentId: created.incident_id,
    incidentType: created.incident_type,
    status: created.incident_status
  };
}

async function updateIncident({ incidentId, incidentData, staffUser, ipAddress, userAgent }) {
  const existing = await getIncidentById(incidentId, staffUser.staffId);
  const prisonId = await resolveOfficerPrisonId(staffUser.staffId);

  if (incidentData.inmate_id !== undefined && incidentData.inmate_id !== null && incidentData.inmate_id !== '') {
    const [[inm]] = await pool.query('SELECT inmate_id, prison_id FROM inmate WHERE inmate_id = ?', [incidentData.inmate_id]);
    if (!inm) {
      throw AppError.validation('Selected inmate was not found.');
    }
    if (inm.prison_id !== prisonId) {
      throw AppError.forbidden('Selected inmate does not belong to your assigned prison.');
    }
  }

  const nextTime = incidentData.incident_time !== undefined
    ? (incidentData.incident_time
        ? (incidentData.incident_time.length === 5 ? `${incidentData.incident_time}:00` : incidentData.incident_time)
        : existing.incident_time)
    : existing.incident_time;

  await pool.execute(
    `UPDATE incident
     SET inmate_id = ?,
         incident_type = ?,
         incident_date = ?,
         incident_time = ?,
         location = ?,
         description = ?,
         severity = ?,
         action_taken = ?,
         investigation_details = ?,
         incident_status = ?,
         remarks = ?
     WHERE incident_id = ?`,
    [
      incidentData.inmate_id !== undefined ? (incidentData.inmate_id || null) : existing.inmate_id,
      incidentData.incident_type !== undefined ? incidentData.incident_type.trim() : existing.incident_type,
      incidentData.incident_date !== undefined ? (incidentData.incident_date || existing.incident_date) : existing.incident_date,
      nextTime,
      incidentData.location !== undefined ? incidentData.location.trim() : existing.location,
      incidentData.description !== undefined ? incidentData.description.trim() : existing.description,
      incidentData.severity !== undefined ? incidentData.severity : existing.severity,
      incidentData.action_taken !== undefined ? (incidentData.action_taken || null) : existing.action_taken,
      incidentData.investigation_details !== undefined ? (incidentData.investigation_details || null) : existing.investigation_details,
      incidentData.incident_status !== undefined ? incidentData.incident_status : existing.incident_status,
      incidentData.remarks !== undefined ? (incidentData.remarks || null) : existing.remarks,
      incidentId
    ]
  );

  await logAuditEvent({
    userId: staffUser.userId,
    actionType: 'INCIDENT_UPDATED',
    ipAddress,
    userAgent,
    details: { incidentId, status: incidentData.incident_status || existing.incident_status }
  });

  const created = await getIncidentById(incidentId, staffUser.staffId);
  return {
    ...created,
    incidentId: created.incident_id,
    incidentType: created.incident_type,
    status: created.incident_status
  };
}

const transferService = require('./transferService');

/**
 * 11. Transfers Management (Delegated to dedicated Transfer Service)
 */
async function listTransfers(staffId) {
  const result = await transferService.listTransfers({ staffId });
  return result.rows;
}

async function requestTransfer({ transferData, staffUser, ipAddress, userAgent }) {
  return transferService.requestTransfer({ transferData, staffUser, ipAddress, userAgent });
}

/**
 * 12. Officer Tasks & Notifications (safely stubbed for removed tables)
 */
async function getOfficerTasks(staffId) {
  return [];
}

async function updateTaskStatus(taskId, status, staffId) {
  return { taskId, status };
}

async function getOfficerNotifications(staffId) {
  return [];
}

async function markNotificationAsRead(notificationId) {
  return { notificationId, is_read: 1 };
}

async function getDailyRollCall({ staffId, date, shift = 'MORNING' }) {
  return { date, shift, records: [], summary: { present: 0, absent: 0, total: 0 } };
}

async function saveDailyRollCall() {
  return { success: true };
}

/**
 * 15. Rehabilitation Overview (Custodial Awareness)
 */
async function getRehabilitationOverview(staffId) {
  const [programs] = await pool.query(
    `SELECT 
       rp.program_id, rp.program_name, rp.program_type, rp.description, rp.objectives,
       rp.start_date, rp.end_date, rp.duration, rp.location, rp.capacity, rp.status,
       COUNT(pe.enrollment_id) AS enrolled_count
     FROM rehabilitationprogram rp
     LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
     GROUP BY rp.program_id
     ORDER BY rp.program_id ASC`
  );

  const [enrollments] = await pool.query(
    `SELECT 
       pe.enrollment_id, pe.inmate_id, pe.enrollment_date, pe.attendance,
       pe.completion_status, pe.overall_progress, pe.skills_acquired, pe.officer_remarks,
       i.inmate_number, i.full_name AS inmate_name,
       rp.program_name
     FROM programenrollment pe
     JOIN inmate i ON pe.inmate_id = i.inmate_id
     LEFT JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
     ORDER BY pe.enrollment_date DESC
     LIMIT 20`
  );

  return { programs, enrollments };
}

/**
 * 16. Operational Reports Engine
 */
async function generateOfficerReport({ reportType = 'ROLL_CALL_SUMMARY', staffId, startDate = null, endDate = null }) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  if (reportType === 'ROLL_CALL_SUMMARY') {
    return {
      reportType,
      title: 'Daily Headcount & Muster Roll Call Summary',
      generatedAt: new Date().toISOString(),
      summary: [],
      records: []
    };
  } else if (reportType === 'CELL_CAPACITY') {
    const [blocks] = await pool.query(
      `SELECT 
         c.block,
         COUNT(c.cell_id) AS total_cells,
         SUM(c.capacity) AS total_capacity,
         SUM(CASE WHEN c.status = 'FULL' THEN 1 ELSE 0 END) AS occupied_cells,
         SUM(CASE WHEN c.status = 'AVAILABLE' THEN 1 ELSE 0 END) AS available_cells
       FROM cell c
       WHERE c.prison_id = ?
       GROUP BY c.block
       ORDER BY c.block`,
      [prisonId]
    );
    return {
      reportType,
      title: 'Institutional Accommodation & Cell Capacity Ledger',
      generatedAt: new Date().toISOString(),
      blocks
    };
  } else if (reportType === 'INCIDENTS_LOG') {
    const [incidents] = await pool.query(
      `SELECT 
         inc.incident_id, inc.incident_type, inc.incident_date, inc.incident_time,
         inc.location, inc.severity, inc.incident_status, inc.description, inc.action_taken,
         i.inmate_number, i.full_name AS inmate_name
       FROM incident inc
       LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
       WHERE inc.prison_id = ?
       ORDER BY inc.incident_date DESC, inc.incident_time DESC
       LIMIT 50`,
      [prisonId]
    );
    return {
      reportType,
      title: 'Security Incidents Log',
      generatedAt: new Date().toISOString(),
      records: incidents
    };
  } else if (reportType === 'VISITORS_LOG') {
    const [visits] = await pool.query(
      `SELECT 
         v.visit_id, v.visit_type, v.visit_date, v.visit_time, v.visitor_pass_number,
         v.check_in_time, v.check_out_time,
         vis.full_name AS visitor_name, vis.relationship_to_inmate,
         i.inmate_number, i.full_name AS inmate_name
       FROM visit v
       JOIN visitor vis ON v.visitor_id = vis.visitor_id
       JOIN inmate i ON v.inmate_id = i.inmate_id
       WHERE v.prison_id = ?
       ORDER BY v.visit_date DESC, v.visit_time DESC
       LIMIT 50`,
      [prisonId]
    );
    return {
      reportType,
      title: 'Visitor Admissions & Custody Screening Ledger',
      generatedAt: new Date().toISOString(),
      records: visits
    };
  }

  throw new Error(`Unsupported report type: ${reportType}`);
}

module.exports = {
  resolveOfficerPrisonId,
  getOfficerStatistics,
  getOfficerOverview,
  listPrisoners,
  getPrisonerById,
  registerPrisoner,
  listCells,
  getCellById,
  createCell,
  updateCell,
  getDailyRollCall,
  saveDailyRollCall,
  listVisitors,
  registerVisitor,
  listIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  listTransfers,
  requestTransfer,
  getOfficerTasks,
  updateTaskStatus,
  getOfficerNotifications,
  markNotificationAsRead,
  getRehabilitationOverview,
  generateOfficerReport
};
