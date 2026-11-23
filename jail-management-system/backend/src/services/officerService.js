const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');

/**
 * Resolves the operational prison_id for the logged-in staff member.
 * If user is SYSTEM_ADMIN or has no prison assigned, defaults to primary prison (1).
 */
async function resolveOfficerPrisonId(staffId) {
  if (!staffId) return 1;
  const [rows] = await pool.query(
    'SELECT prison_id FROM staff WHERE staff_id = ?',
    [staffId]
  );
  return (rows[0] && rows[0].prison_id) ? rows[0].prison_id : 1;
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
       inmate_id IN (SELECT inmate_id FROM cellassignment ca JOIN cell c ON ca.cell_id = c.cell_id WHERE c.prison_id = ? AND ca.status = 'ACTIVE')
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
     FROM cellassignment ca
     JOIN cell c ON ca.cell_id = c.cell_id
     WHERE c.prison_id = ? AND ca.status = 'ACTIVE'`,
    [prisonId]
  );

  const availableBeds = Math.max(0, (cellRows[0]?.totalCapacity || 0) - (activeOccupancy[0]?.occupiedBeds || 0));

  // 5. Pending Transfers
  const [transferRows] = await pool.query(
    `SELECT COUNT(*) AS pendingTransfers
     FROM prisontransfer
     WHERE (prison_id = ? OR to_prison_id = ?) AND transfer_status = 'PENDING'`,
    [prisonId, prisonId]
  );

  // 6. Today's Registered Visitors
  const [visitorRows] = await pool.query(
    `SELECT COUNT(*) AS todayVisitors
     FROM visit v
     JOIN inmate i ON v.inmate_id = i.inmate_id
     WHERE (v.prison_id = ? OR i.prison_id = ?) AND DATE(v.visit_date) = CURDATE()`,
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

  // 8. Pending Tasks assigned to this Officer
  const [taskRows] = await pool.query(
    `SELECT COUNT(*) AS pendingTasks
     FROM officer_tasks
     WHERE staff_id = ? AND status IN ('PENDING', 'IN_PROGRESS')`,
    [staffId]
  );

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
    pendingTasks: Number(taskRows[0]?.pendingTasks || 0)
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
    prison_id: 1,
    prison_code: 'PRIS-WEL-01',
    prison_name: 'Welikada Maximum Security Prison',
    prison_type: 'Maximum Security',
    district: 'Colombo'
  };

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
     LEFT JOIN cellassignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE a.prison_id = ?
     ORDER BY a.admission_date DESC, a.admission_time DESC
     LIMIT 5`,
    [prisonId]
  );

  // B. Pending & Recent Transfers (5)
  const [transfers] = await pool.query(
    `SELECT 
       pt.transfer_id, pt.transfer_reference, pt.transfer_date, pt.transfer_reason,
       pt.transfer_status, pt.priority, pt.remarks,
       i.inmate_id, i.inmate_number, i.full_name AS inmate_name,
       p_from.prison_name AS from_prison,
       p_to.prison_name AS to_prison
     FROM prisontransfer pt
     JOIN inmate i ON pt.inmate_id = i.inmate_id
     LEFT JOIN prison p_from ON pt.prison_id = p_from.prison_id
     LEFT JOIN prison p_to ON pt.to_prison_id = p_to.prison_id
     WHERE pt.prison_id = ? OR pt.to_prison_id = ?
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
       v.visit_id, v.visit_type, v.visit_date, v.visit_time, v.visitor_pass_number,
       v.check_in_time, v.check_out_time,
       vis.full_name AS visitor_name, vis.relationship_to_inmate,
       i.inmate_number, i.full_name AS inmate_name
     FROM visit v
     JOIN visitor vis ON v.visitor_id = vis.visitor_id
     JOIN inmate i ON v.inmate_id = i.inmate_id
     WHERE v.prison_id = ? OR i.prison_id = ?
     ORDER BY v.visit_date DESC, v.visit_time DESC
     LIMIT 5`,
    [prisonId, prisonId]
  );

  return {
    institution,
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
     LEFT JOIN cellassignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE ${whereSql}`,
    params
  );
  const total = countResult[0]?.total || 0;

  // Data
  const [inmates] = await pool.query(
    `SELECT 
       i.inmate_id, i.inmate_number, i.first_name, i.last_name, i.full_name,
       i.NIC, i.date_of_birth, i.gender, i.nationality, i.admission_date,
       i.legal_status, i.inmate_status, i.next_of_kin_name, i.next_of_kin_relationship,
       i.next_of_kin_phone,
       c.cell_id, c.block, c.floor, c.cell_number, c.cell_type, c.security_level
     FROM inmate i
     LEFT JOIN cellassignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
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
     LEFT JOIN cellassignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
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
            legal_status, committing_authority, court_name, case_number, remarks
     FROM admission
     WHERE inmate_id = ?
     ORDER BY admission_date DESC`,
    [inmateId]
  );

  // Fetch transfer history
  const [transfers] = await pool.query(
    `SELECT pt.*, p_to.prison_name AS destination_prison
     FROM prisontransfer pt
     LEFT JOIN prison p_to ON pt.to_prison_id = p_to.prison_id
     WHERE pt.inmate_id = ?
     ORDER BY pt.transfer_date DESC`,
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
 */
async function registerPrisoner({ prisonerData, staffUser, ipAddress, userAgent }) {
  const prisonId = await resolveOfficerPrisonId(staffUser.staffId);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const inmateNumber = prisonerData.inmate_number || `INM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const fullName = `${prisonerData.first_name} ${prisonerData.last_name}`.trim();

    // 1. Insert Inmate
    const [inmateRes] = await connection.execute(
      `INSERT INTO inmate (
        inmate_number, first_name, last_name, full_name, NIC, date_of_birth,
        gender, nationality, address, admission_date, legal_status, inmate_status,
        next_of_kin_name, next_of_kin_relationship, next_of_kin_phone, next_of_kin_status,
        prison_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, 'ACTIVE', ?, ?, ?, 'ACTIVE', ?)`,
      [
        inmateNumber,
        prisonerData.first_name.trim(),
        prisonerData.last_name.trim(),
        fullName,
        prisonerData.NIC ? prisonerData.NIC.trim() : null,
        prisonerData.date_of_birth,
        prisonerData.gender || 'MALE',
        prisonerData.nationality || 'Sri Lankan',
        prisonerData.address || null,
        prisonerData.legal_status || 'REMAND',
        prisonerData.next_of_kin_name || null,
        prisonerData.next_of_kin_relationship || null,
        prisonerData.next_of_kin_phone || null,
        prisonId
      ]
    );

    const inmateId = inmateRes.insertId;

    // 2. Cell Assignment if cell selected
    if (prisonerData.cell_id) {
      await connection.execute(
        `INSERT INTO cellassignment (
          inmate_id, cell_id, assignment_date, assignment_reason, status, remarks
        ) VALUES (?, ?, CURDATE(), 'Initial intake accommodation', 'ACTIVE', ?)`,
        [inmateId, prisonerData.cell_id, prisonerData.remarks || 'Standard committal']
      );
    }

    // 3. Admission Record
    const admissionNumber = `ADM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    await connection.execute(
      `INSERT INTO admission (
        inmate_id, prison_id, admission_number, admission_date, admission_time,
        admission_type, legal_status, committing_authority, court_name, case_number, remarks
      ) VALUES (?, ?, ?, CURDATE(), CURTIME(), ?, ?, ?, ?, ?, ?)`,
      [
        inmateId,
        prisonId,
        admissionNumber,
        prisonerData.admission_type || 'Court Committal',
        prisonerData.legal_status || 'REMAND',
        prisonerData.committing_authority || 'Magistrate Court',
        prisonerData.court_name || null,
        prisonerData.case_number || null,
        prisonerData.remarks || null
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
        fullName,
        prisonId,
        cellId: prisonerData.cell_id || null
      }
    });

    return {
      inmateId,
      inmateNumber,
      fullName,
      admissionNumber,
      prisonId
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * 6. Cell Accommodation List
 */
async function listCells(staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  const [cells] = await pool.query(
    `SELECT 
       c.cell_id, c.prison_id, c.block, c.floor, c.cell_number, c.cell_type,
       c.capacity, c.security_level, c.status, c.remarks,
       COUNT(ca.assignment_id) AS currentOccupants
     FROM cell c
     LEFT JOIN cellassignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
     WHERE c.prison_id = ?
     GROUP BY c.cell_id
     ORDER BY c.block, c.cell_number`,
    [prisonId]
  );

  return cells;
}

/**
 * 7. Daily Roll Call (Get by Date and Shift)
 */
async function getDailyRollCall({ staffId, date, shift = 'MORNING' }) {
  const prisonId = await resolveOfficerPrisonId(staffId);
  const targetDate = date || new Date().toISOString().split('T')[0];

  // Get all active inmates belonging to this prison
  const [inmates] = await pool.query(
    `SELECT 
       i.inmate_id, i.inmate_number, i.full_name, i.gender, i.legal_status,
       c.cell_id, c.block, c.cell_number,
       rc.roll_call_id, rc.attendance_status, rc.remarks, rc.recorded_by,
       s.full_name AS recorded_by_name
     FROM inmate i
     LEFT JOIN cellassignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     LEFT JOIN daily_roll_call rc ON i.inmate_id = rc.inmate_id 
       AND rc.roll_call_date = ? 
       AND rc.shift = ?
     LEFT JOIN staff s ON rc.recorded_by = s.staff_id
     WHERE i.inmate_status = 'ACTIVE' AND (i.prison_id = ? OR c.prison_id = ?)
     ORDER BY c.block, c.cell_number, i.full_name`,
    [targetDate, shift, prisonId, prisonId]
  );

  // Attendance summary
  const summary = {
    total: inmates.length,
    present: inmates.filter(i => (i.attendance_status || 'PRESENT') === 'PRESENT').length,
    absent: inmates.filter(i => i.attendance_status === 'ABSENT').length,
    hospital: inmates.filter(i => i.attendance_status === 'HOSPITAL').length,
    court: inmates.filter(i => i.attendance_status === 'COURT').length,
    approvedMovement: inmates.filter(i => i.attendance_status === 'APPROVED_MOVEMENT').length
  };

  return {
    date: targetDate,
    shift,
    summary,
    records: inmates
  };
}

/**
 * 8. Submit / Save Daily Roll Call
 */
async function saveDailyRollCall({ rollCallData, staffUser, ipAddress, userAgent }) {
  const prisonId = await resolveOfficerPrisonId(staffUser.staffId);
  const { date, shift, records } = rollCallData;
  const targetDate = date || new Date().toISOString().split('T')[0];
  const targetShift = shift || 'MORNING';

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    for (const item of records) {
      await connection.execute(
        `INSERT INTO daily_roll_call (
          roll_call_date, inmate_id, prison_id, cell_id, shift,
          attendance_status, remarks, recorded_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          attendance_status = VALUES(attendance_status),
          remarks = VALUES(remarks),
          recorded_by = VALUES(recorded_by),
          updated_at = NOW()`,
        [
          targetDate,
          item.inmate_id,
          prisonId,
          item.cell_id || null,
          targetShift,
          item.attendance_status || 'PRESENT',
          item.remarks || null,
          staffUser.staffId
        ]
      );
    }

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'ROLL_CALL_SAVED',
      ipAddress,
      userAgent,
      details: {
        date: targetDate,
        shift: targetShift,
        recordCount: records.length,
        staffId: staffUser.staffId
      }
    });

    return {
      success: true,
      date: targetDate,
      shift: targetShift,
      savedCount: records.length
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * 9. Visitor Management (List & Register)
 */
async function listVisitors(staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  const [visits] = await pool.query(
    `SELECT 
       v.visit_id, v.visitor_id, v.inmate_id, v.visit_type, v.visit_date,
       v.visit_time, v.check_in_time, v.check_out_time, v.visitor_pass_number,
       vis.full_name AS visitor_name, vis.identification_type, vis.identification_number,
       vis.phone, vis.relationship_to_inmate, vis.verification_status,
       i.inmate_number, i.full_name AS inmate_name
     FROM visit v
     JOIN visitor vis ON v.visitor_id = vis.visitor_id
     JOIN inmate i ON v.inmate_id = i.inmate_id
     WHERE v.prison_id = ? OR i.prison_id = ?
     ORDER BY v.visit_date DESC, v.visit_time DESC`,
    [prisonId, prisonId]
  );

  return visits;
}

async function registerVisitor({ visitData, staffUser, ipAddress, userAgent }) {
  const prisonId = await resolveOfficerPrisonId(staffUser.staffId);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check or insert visitor
    let visitorId;
    const [existing] = await connection.execute(
      'SELECT visitor_id FROM visitor WHERE identification_number = ?',
      [visitData.identification_number.trim()]
    );

    if (existing.length > 0) {
      visitorId = existing[0].visitor_id;
    } else {
      const visitorNumber = `VIS-${Math.floor(100 + Math.random() * 900)}`;
      const [vRes] = await connection.execute(
        `INSERT INTO visitor (
          visitor_number, full_name, identification_type, identification_number,
          address, phone, relationship_to_inmate, verification_status, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'VERIFIED', 'ACTIVE')`,
        [
          visitorNumber,
          visitData.full_name.trim(),
          visitData.identification_type || 'NIC',
          visitData.identification_number.trim(),
          visitData.address || null,
          visitData.phone || null,
          visitData.relationship_to_inmate || 'Family Member'
        ]
      );
      visitorId = vRes.insertId;
    }

    // Insert visit
    const passNumber = `PASS-${visitData.prison_code || 'WEL'}-${Math.floor(100 + Math.random() * 900)}`;
    const [visitRes] = await connection.execute(
      `INSERT INTO visit (
        visitor_id, inmate_id, visit_type, visit_date, visit_time,
        booking_date, check_in_time, visitor_pass_number, prison_id
      ) VALUES (?, ?, ?, CURDATE(), CURTIME(), NOW(), NOW(), ?, ?)`,
      [
        visitorId,
        visitData.inmate_id,
        visitData.visit_type || 'Family Visit',
        passNumber,
        prisonId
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
        inmateId: visitData.inmate_id,
        passNumber,
        prisonId
      }
    });

    return {
      visitId: visitRes.insertId,
      visitorId,
      passNumber,
      visitorName: visitData.full_name
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * 10. Incident Reporting (List & Submit)
 */
async function listIncidents(staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  const [incidents] = await pool.query(
    `SELECT 
       inc.incident_id, inc.incident_type, inc.incident_date, inc.incident_time,
       inc.location, inc.description, inc.severity, inc.action_taken,
       inc.incident_status, inc.remarks, inc.created_at,
       i.inmate_id, i.inmate_number, i.full_name AS inmate_name
     FROM incident inc
     LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
     WHERE inc.prison_id = ? OR inc.prison_id IS NULL
     ORDER BY inc.incident_date DESC, inc.incident_time DESC`,
    [prisonId]
  );

  return incidents;
}

async function createIncident({ incidentData, staffUser, ipAddress, userAgent }) {
  const prisonId = await resolveOfficerPrisonId(staffUser.staffId);

  const [res] = await pool.execute(
    `INSERT INTO incident (
      inmate_id, incident_type, incident_date, incident_time, location,
      description, severity, action_taken, incident_status, remarks, prison_id
    ) VALUES (?, ?, CURDATE(), CURTIME(), ?, ?, ?, ?, ?, ?, ?)`,
    [
      incidentData.inmate_id || null,
      incidentData.incident_type.trim(),
      incidentData.location.trim(),
      incidentData.description.trim(),
      incidentData.severity || 'MEDIUM',
      incidentData.action_taken || null,
      incidentData.incident_status || 'REPORTED',
      incidentData.remarks || `Reported by Officer ${staffUser.fullName}`,
      prisonId
    ]
  );

  const incidentId = res.insertId;

  // Also log notification for staff in this prison
  await pool.execute(
    `INSERT INTO officer_notifications (recipient_staff_id, prison_id, title, message, type, is_read, link)
     VALUES (?, ?, ?, ?, 'INCIDENT', 0, '/officer/dashboard')`,
    [
      null, // broadcast to prison officers
      prisonId,
      `New Security Incident: ${incidentData.incident_type}`,
      `Severity ${incidentData.severity || 'MEDIUM'} at ${incidentData.location.trim()}. Reported by ${staffUser.fullName}.`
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

  return {
    incidentId,
    incidentType: incidentData.incident_type,
    status: incidentData.incident_status || 'REPORTED'
  };
}

/**
 * 11. Transfers Management (List & Request)
 */
async function listTransfers(staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);

  const [transfers] = await pool.query(
    `SELECT 
       pt.transfer_id, pt.transfer_reference, pt.transfer_date, pt.transfer_reason,
       pt.transfer_status, pt.priority, pt.remarks, pt.created_at,
       i.inmate_id, i.inmate_number, i.full_name AS inmate_name,
       p_from.prison_name AS from_prison,
       p_to.prison_name AS to_prison
     FROM prisontransfer pt
     JOIN inmate i ON pt.inmate_id = i.inmate_id
     LEFT JOIN prison p_from ON pt.prison_id = p_from.prison_id
     LEFT JOIN prison p_to ON pt.to_prison_id = p_to.prison_id
     WHERE pt.prison_id = ? OR pt.to_prison_id = ?
     ORDER BY pt.transfer_id DESC`,
    [prisonId, prisonId]
  );

  return transfers;
}

async function requestTransfer({ transferData, staffUser, ipAddress, userAgent }) {
  const prisonId = await resolveOfficerPrisonId(staffUser.staffId);
  const ref = `TRF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const [res] = await pool.execute(
    `INSERT INTO prisontransfer (
      transfer_reference, inmate_id, prison_id, to_prison_id,
      transfer_date, transfer_reason, transfer_status, priority, requested_by, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`,
    [
      ref,
      transferData.inmate_id,
      prisonId,
      transferData.to_prison_id,
      transferData.transfer_date || new Date().toISOString().split('T')[0],
      transferData.transfer_reason.trim(),
      transferData.priority || 'MEDIUM',
      staffUser.staffId,
      transferData.remarks || `Requested by Officer ${staffUser.fullName}`
    ]
  );

  await logAuditEvent({
    userId: staffUser.userId,
    actionType: 'TRANSFER_REQUESTED',
    ipAddress,
    userAgent,
    details: {
      transferId: res.insertId,
      reference: ref,
      inmateId: transferData.inmate_id,
      fromPrison: prisonId,
      toPrison: transferData.to_prison_id
    }
  });

  return {
    transferId: res.insertId,
    transferReference: ref,
    status: 'PENDING'
  };
}

/**
 * 12. Officer Tasks & Notifications
 */
async function getOfficerTasks(staffId) {
  const [tasks] = await pool.query(
    `SELECT task_id, title, description, priority, status, due_date, created_at
     FROM officer_tasks
     WHERE staff_id = ?
     ORDER BY FIELD(status, 'PENDING', 'IN_PROGRESS', 'COMPLETED'), due_date ASC`,
    [staffId]
  );
  return tasks;
}

async function updateTaskStatus(taskId, status, staffId) {
  await pool.execute(
    `UPDATE officer_tasks
     SET status = ?
     WHERE task_id = ? AND staff_id = ?`,
    [status, taskId, staffId]
  );
  return { taskId, status };
}

async function getOfficerNotifications(staffId) {
  const prisonId = await resolveOfficerPrisonId(staffId);
  const [notifs] = await pool.query(
    `SELECT notification_id, title, message, type, is_read, link, created_at
     FROM officer_notifications
     WHERE recipient_staff_id = ? OR (recipient_staff_id IS NULL AND prison_id = ?)
     ORDER BY created_at DESC
     LIMIT 20`,
    [staffId, prisonId]
  );
  return notifs;
}

async function markNotificationAsRead(notificationId) {
  await pool.execute(
    'UPDATE officer_notifications SET is_read = 1 WHERE notification_id = ?',
    [notificationId]
  );
  return { notificationId, is_read: 1 };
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
     LEFT JOIN programenrollment pe ON rp.enrollment_id = pe.enrollment_id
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
     LEFT JOIN rehabilitationprogram rp ON pe.enrollment_id = rp.enrollment_id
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
    const [rows] = await pool.query(
      `SELECT 
         attendance_status, 
         COUNT(*) AS count 
       FROM daily_roll_call 
       WHERE prison_id = ? AND roll_call_date = CURDATE()
       GROUP BY attendance_status`,
      [prisonId]
    );
    const [details] = await pool.query(
      `SELECT 
         rc.roll_call_id, rc.roll_call_date, rc.shift, rc.attendance_status, rc.remarks,
         i.inmate_number, i.full_name AS inmate_name,
         c.block, c.cell_number
       FROM daily_roll_call rc
       JOIN inmate i ON rc.inmate_id = i.inmate_id
       LEFT JOIN cell c ON rc.cell_id = c.cell_id
       WHERE rc.prison_id = ? AND rc.roll_call_date = CURDATE()
       ORDER BY c.block, c.cell_number`,
      [prisonId]
    );
    return {
      reportType,
      title: 'Daily Headcount & Muster Roll Call Summary',
      generatedAt: new Date().toISOString(),
      summary: rows,
      records: details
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
      title: 'Security Incidents & Disciplinary Log',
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
  getDailyRollCall,
  saveDailyRollCall,
  listVisitors,
  registerVisitor,
  listIncidents,
  createIncident,
  listTransfers,
  requestTransfer,
  getOfficerTasks,
  updateTaskStatus,
  getOfficerNotifications,
  markNotificationAsRead,
  getRehabilitationOverview,
  generateOfficerReport
};
