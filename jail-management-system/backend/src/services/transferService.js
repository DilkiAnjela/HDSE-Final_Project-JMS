'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateNextCode } = require('./idGeneratorService');
const AppError = require('../utils/AppError');

const TRANSFER_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'SCHEDULED',
  'IN_TRANSIT',
  'COMPLETED',
  'CANCELLED'
];

const TRANSFER_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const TRANSFER_SELECT_SQL = `
  SELECT
    pt.transfer_id,
    pt.transfer_reference,
    pt.inmate_id,
    pt.from_prison_id,
    pt.to_prison_id,
    pt.destination,
    DATE_FORMAT(pt.request_date, '%Y-%m-%d') AS request_date,
    DATE_FORMAT(pt.scheduled_date, '%Y-%m-%d') AS scheduled_date,
    pt.transfer_reason,
    pt.requested_by,
    pt.transfer_status,
    pt.priority,
    pt.remarks,
    DATE_FORMAT(pt.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
    DATE_FORMAT(pt.updated_at, '%Y-%m-%d %H:%i:%s') AS updated_at,
    i.inmate_number,
    i.full_name AS inmate_name,
    i.inmate_status,
    i.prison_id AS current_prison_id,
    curr_p.prison_name AS current_prison_name,
    COALESCE(
      (SELECT CONCAT(COALESCE(c2.block, ''), CASE WHEN c2.block IS NOT NULL AND c2.cell_number IS NOT NULL THEN ' - ' ELSE '' END, COALESCE(c2.cell_number, ''))
       FROM cell_assignment ca2
       JOIN cell c2 ON ca2.cell_id = c2.cell_id
       WHERE ca2.inmate_id = i.inmate_id AND ca2.status = 'ACTIVE'
       ORDER BY ca2.assignment_id DESC LIMIT 1),
      (SELECT CONCAT(COALESCE(c3.block, ''), CASE WHEN c3.block IS NOT NULL AND c3.cell_number IS NOT NULL THEN ' - ' ELSE '' END, COALESCE(c3.cell_number, ''))
       FROM cell c3 WHERE c3.cell_id = i.cell_id LIMIT 1)
    ) AS current_cell,
    pf.prison_code AS from_prison_code,
    pf.prison_name AS from_prison,
    pf.district AS from_prison_district,
    pto.prison_code AS to_prison_code,
    COALESCE(NULLIF(TRIM(pt.destination), ''), pto.prison_name) AS to_prison,
    pto.district AS to_prison_district,
    COALESCE(NULLIF(TRIM(pt.destination), ''), pto.prison_name) AS destination_prison_name,
    pto.prison_code AS destination_prison_code,
    pto.district AS destination_prison_district,
    s.full_name AS requested_by_name,
    s.staff_number AS requested_by_staff_number,
    s.designation AS requested_by_designation
  FROM prison_transfer pt
  JOIN inmate i ON pt.inmate_id = i.inmate_id
  LEFT JOIN prison curr_p ON i.prison_id = curr_p.prison_id
  LEFT JOIN prison pf ON pt.from_prison_id = pf.prison_id
  LEFT JOIN prison pto ON pt.to_prison_id = pto.prison_id
  LEFT JOIN staff s ON pt.requested_by = s.staff_id
`;

/**
 * Resolves the authenticated officer's staff record and assigned prison strictly from DB.
 */
async function resolveAuthenticatedOfficerPrison(staffId, conn = pool) {
  if (!staffId) {
    throw AppError.forbidden('Authenticated staff profile is required for transfer operations.');
  }

  const [rows] = await conn.query(
    `SELECT
       s.staff_id,
       s.staff_number,
       s.full_name,
       s.designation,
       s.prison_id,
       p.prison_code,
       p.prison_name,
       p.district,
       p.status AS prison_status
     FROM staff s
     JOIN prison p ON s.prison_id = p.prison_id
     WHERE s.staff_id = ?`,
    [staffId]
  );

  if (rows.length === 0 || !rows[0].prison_id) {
    throw AppError.forbidden('Officer is not assigned to a valid prison facility.');
  }
  if (rows[0].prison_status !== 'ACTIVE') {
    throw AppError.forbidden('Assigned prison facility is not currently active.');
  }

  return rows[0];
}

async function generateUniqueTransferReference(conn, transferId) {
  const year = new Date().getFullYear();
  let seq = parseInt(String(transferId).replace(/\D/g, ''), 10) || 1;
  while (true) {
    const candidate = `TRF-${year}-${String(seq).padStart(4, '0')}`;
    const [existing] = await conn.query(
      'SELECT 1 FROM prison_transfer WHERE transfer_reference = ? LIMIT 1 FOR UPDATE',
      [candidate]
    );
    if (existing.length === 0) return candidate;
    seq += 1;
  }
}

async function getTransferLookups(staffId) {
  const officerCtx = await resolveAuthenticatedOfficerPrison(staffId);
  const officerPrisonId = officerCtx.prison_id;

  const [destinationPrisons] = await pool.query(
    `SELECT prison_id, prison_code, prison_name, prison_type, district, address, status
     FROM prison
     WHERE status = 'ACTIVE' AND prison_id <> ?
     ORDER BY prison_name ASC`,
    [officerPrisonId]
  );

  // Eligible inmates: ACTIVE, physically housed at officer's prison, not moved away by a COMPLETED transfer,
  // and not already having an open in-flight transfer.
  const [eligibleInmates] = await pool.query(
    `SELECT DISTINCT
       i.inmate_id,
       i.inmate_number,
       i.full_name,
       i.legal_status,
       i.inmate_status,
       i.prison_id,
       p.prison_name,
       c.block AS cell_block,
       c.cell_number,
       CONCAT(COALESCE(c.block, ''), CASE WHEN c.block IS NOT NULL AND c.cell_number IS NOT NULL THEN ' - ' ELSE '' END, COALESCE(c.cell_number, '')) AS current_cell
     FROM inmate i
     LEFT JOIN prison p ON i.prison_id = p.prison_id
     LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE i.inmate_status = 'ACTIVE'
       AND (i.prison_id = ? OR c.prison_id = ?)
       AND NOT EXISTS (
         SELECT 1 FROM prison_transfer pt_open
         WHERE pt_open.inmate_id = i.inmate_id
           AND pt_open.transfer_status IN ('PENDING', 'APPROVED', 'SCHEDULED', 'IN_TRANSIT')
       )
       AND NOT EXISTS (
         SELECT 1 FROM prison_transfer pt_done
         WHERE pt_done.inmate_id = i.inmate_id
           AND pt_done.transfer_status = 'COMPLETED'
           AND pt_done.from_prison_id = ?
           AND pt_done.to_prison_id <> ?
           AND COALESCE(pt_done.scheduled_date, pt_done.request_date) >= i.admission_date
       )
     ORDER BY i.full_name ASC`,
    [officerPrisonId, officerPrisonId, officerPrisonId, officerPrisonId]
  );

  const [allPrisons] = await pool.query(
    `SELECT prison_id, prison_code, prison_name, prison_type, district, address, status
     FROM prison
     ORDER BY prison_name ASC`
  );

  return {
    fromPrison: {
      prison_id: officerCtx.prison_id,
      prison_code: officerCtx.prison_code,
      prison_name: officerCtx.prison_name,
      district: officerCtx.district
    },
    officerStaff: {
      staff_id: officerCtx.staff_id,
      staff_number: officerCtx.staff_number,
      full_name: officerCtx.full_name,
      designation: officerCtx.designation
    },
    destinationPrisons,
    allPrisons,
    eligibleInmates
  };
}

async function getTransferStatistics(staffId) {
  const officerCtx = await resolveAuthenticatedOfficerPrison(staffId);
  const prisonId = officerCtx.prison_id;

  const [[counts]] = await pool.query(
    `SELECT
       COUNT(*) AS totalTransfers,
       SUM(CASE WHEN transfer_status = 'PENDING' THEN 1 ELSE 0 END) AS pendingTransfers,
       SUM(CASE WHEN transfer_status = 'APPROVED' THEN 1 ELSE 0 END) AS approvedTransfers,
       SUM(CASE WHEN transfer_status = 'SCHEDULED' THEN 1 ELSE 0 END) AS scheduledTransfers,
       SUM(CASE WHEN transfer_status = 'IN_TRANSIT' THEN 1 ELSE 0 END) AS inTransitTransfers,
       SUM(CASE WHEN transfer_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completedTransfers,
       SUM(CASE WHEN transfer_status IN ('CANCELLED', 'REJECTED') THEN 1 ELSE 0 END) AS cancelledOrRejectedTransfers,
       SUM(CASE WHEN from_prison_id = ? THEN 1 ELSE 0 END) AS outgoingTransfers,
       SUM(CASE WHEN to_prison_id = ? THEN 1 ELSE 0 END) AS incomingTransfers,
       SUM(CASE WHEN priority = 'LOW' THEN 1 ELSE 0 END) AS lowPriority,
       SUM(CASE WHEN priority = 'MEDIUM' THEN 1 ELSE 0 END) AS mediumPriority,
       SUM(CASE WHEN priority = 'HIGH' THEN 1 ELSE 0 END) AS highPriority,
       SUM(CASE WHEN priority = 'URGENT' THEN 1 ELSE 0 END) AS urgentPriority
     FROM prison_transfer
     WHERE from_prison_id = ? OR to_prison_id = ?`,
    [prisonId, prisonId, prisonId, prisonId]
  );

  return {
    officerPrison: {
      prison_id: officerCtx.prison_id,
      prison_code: officerCtx.prison_code,
      prison_name: officerCtx.prison_name,
      district: officerCtx.district
    },
    totalTransfers: Number(counts?.totalTransfers || 0),
    pendingTransfers: Number(counts?.pendingTransfers || 0),
    approvedTransfers: Number(counts?.approvedTransfers || 0),
    scheduledTransfers: Number(counts?.scheduledTransfers || 0),
    inTransitTransfers: Number(counts?.inTransitTransfers || 0),
    completedTransfers: Number(counts?.completedTransfers || 0),
    cancelledOrRejectedTransfers: Number(counts?.cancelledOrRejectedTransfers || 0),
    outgoingTransfers: Number(counts?.outgoingTransfers || 0),
    incomingTransfers: Number(counts?.incomingTransfers || 0),
    byPriority: {
      LOW: Number(counts?.lowPriority || 0),
      MEDIUM: Number(counts?.mediumPriority || 0),
      HIGH: Number(counts?.highPriority || 0),
      URGENT: Number(counts?.urgentPriority || 0)
    }
  };
}

function attachDirection(row, officerPrisonId) {
  return {
    ...row,
    direction: row.from_prison_id === officerPrisonId ? 'OUTGOING' : 'INCOMING'
  };
}

async function listTransfers({
  staffId,
  direction = 'ALL',
  search = '',
  transferStatus = '',
  priority = '',
  fromPrisonId = '',
  toPrisonId = '',
  requestDateFrom = '',
  requestDateTo = '',
  scheduledDateFrom = '',
  scheduledDateTo = '',
  page = 1,
  limit = 50
}) {
  const officerCtx = await resolveAuthenticatedOfficerPrison(staffId);
  const officerPrisonId = officerCtx.prison_id;

  const where = ['(pt.from_prison_id = ? OR pt.to_prison_id = ?)'];
  const params = [officerPrisonId, officerPrisonId];

  const dirUpper = String(direction || 'ALL').trim().toUpperCase();
  if (dirUpper === 'OUTGOING') {
    where.push('pt.from_prison_id = ?');
    params.push(officerPrisonId);
  } else if (dirUpper === 'INCOMING') {
    where.push('pt.to_prison_id = ?');
    params.push(officerPrisonId);
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    where.push(
      '(pt.transfer_reference LIKE ? OR pt.transfer_id LIKE ? OR i.inmate_number LIKE ? OR i.full_name LIKE ? OR pf.prison_name LIKE ? OR pto.prison_name LIKE ? OR pt.destination LIKE ? OR pt.transfer_reason LIKE ?)'
    );
    params.push(term, term, term, term, term, term, term, term);
  }

  if (transferStatus && transferStatus.trim()) {
    const statuses = transferStatus
      .split(',')
      .map(s => s.trim().toUpperCase())
      .filter(s => TRANSFER_STATUSES.includes(s));
    if (statuses.length > 0) {
      where.push(`pt.transfer_status IN (${statuses.map(() => '?').join(',')})`);
      params.push(...statuses);
    }
  }

  if (priority && priority.trim()) {
    where.push('pt.priority = ?');
    params.push(priority.trim().toUpperCase());
  }

  if (fromPrisonId && fromPrisonId.trim()) {
    where.push('pt.from_prison_id = ?');
    params.push(fromPrisonId.trim());
  }

  if (toPrisonId && toPrisonId.trim()) {
    where.push('(pt.to_prison_id = ? OR pt.destination = ?)');
    params.push(toPrisonId.trim(), toPrisonId.trim());
  }

  if (requestDateFrom && requestDateFrom.trim()) {
    where.push('pt.request_date >= ?');
    params.push(requestDateFrom.trim());
  }

  if (requestDateTo && requestDateTo.trim()) {
    where.push('pt.request_date <= ?');
    params.push(requestDateTo.trim());
  }

  if (scheduledDateFrom && scheduledDateFrom.trim()) {
    where.push('pt.scheduled_date >= ?');
    params.push(scheduledDateFrom.trim());
  }

  if (scheduledDateTo && scheduledDateTo.trim()) {
    where.push('pt.scheduled_date <= ?');
    params.push(scheduledDateTo.trim());
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const offset = (pageNum - 1) * pageSize;

  const whereSql = where.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM prison_transfer pt
     JOIN inmate i ON pt.inmate_id = i.inmate_id
     LEFT JOIN prison pf ON pt.from_prison_id = pf.prison_id
     LEFT JOIN prison pto ON pt.to_prison_id = pto.prison_id
     WHERE ${whereSql}`,
    params
  );

  const [rows] = await pool.query(
    `${TRANSFER_SELECT_SQL}
     WHERE ${whereSql}
     ORDER BY pt.created_at DESC, pt.transfer_id DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    rows: rows.map(r => attachDirection(r, officerPrisonId)),
    pagination: {
      total: Number(countRow?.total || 0),
      page: pageNum,
      limit: pageSize,
      totalPages: Math.max(1, Math.ceil(Number(countRow?.total || 0) / pageSize))
    }
  };
}

async function getTransferById(transferId, staffId) {
  const officerCtx = await resolveAuthenticatedOfficerPrison(staffId);
  const officerPrisonId = officerCtx.prison_id;

  const [rows] = await pool.query(
    `${TRANSFER_SELECT_SQL}
     WHERE pt.transfer_id = ?`,
    [transferId]
  );
  if (rows.length === 0) {
    throw AppError.notFound('Transfer record not found.');
  }

  const record = rows[0];
  if (record.from_prison_id !== officerPrisonId && record.to_prison_id !== officerPrisonId) {
    throw AppError.forbidden('Access denied. This transfer belongs to unrelated prison facilities.');
  }

  return attachDirection(record, officerPrisonId);
}

async function resolveDestinationPrison(conn, { toPrisonId, destination }, fromPrisonId) {
  const idCandidate = toPrisonId ? String(toPrisonId).trim() : '';
  const nameOrIdCandidate = destination ? String(destination).trim() : '';

  let destRows = [];
  if (idCandidate) {
    [destRows] = await conn.query(
      'SELECT prison_id, prison_name, status FROM prison WHERE prison_id = ? LIMIT 1',
      [idCandidate]
    );
  } else if (nameOrIdCandidate) {
    [destRows] = await conn.query(
      'SELECT prison_id, prison_name, status FROM prison WHERE prison_id = ? OR prison_name = ? LIMIT 1',
      [nameOrIdCandidate, nameOrIdCandidate]
    );
  }

  if (destRows.length === 0) {
    throw AppError.validation('Destination prison does not exist.', [
      { field: 'destination', message: 'Selected destination prison was not found.' }
    ]);
  }
  const destPrison = destRows[0];
  if (destPrison.prison_id === fromPrisonId) {
    throw AppError.validation(
      'Destination prison must be different from the originating prison.',
      [{ field: 'destination', message: 'Destination prison cannot be the same as the originating prison.' }]
    );
  }
  if (destPrison.status !== 'ACTIVE') {
    throw AppError.validation('Destination prison is not currently active.', [
      { field: 'destination', message: 'Selected destination prison is inactive.' }
    ]);
  }
  return destPrison;
}

async function requestTransfer({ transferData, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const officerCtx = await resolveAuthenticatedOfficerPrison(staffUser.staffId, connection);
    const fromPrisonId = officerCtx.prison_id;
    const destPrison = await resolveDestinationPrison(
      connection,
      { toPrisonId: transferData.to_prison_id, destination: transferData.destination },
      fromPrisonId
    );
    const toPrisonId = destPrison.prison_id;
    const destinationName = destPrison.prison_name;

    const [inmateRows] = await connection.query(
      'SELECT * FROM inmate WHERE inmate_id = ? FOR UPDATE',
      [transferData.inmate_id]
    );
    if (inmateRows.length === 0) {
      throw AppError.validation('Selected inmate does not exist.', [
        { field: 'inmate_id', message: 'Selected inmate was not found.' }
      ]);
    }
    const inmate = inmateRows[0];

    if (inmate.inmate_status !== 'ACTIVE') {
      throw AppError.validation(
        `Inmate is currently ${inmate.inmate_status} and is not eligible for transfer.`,
        [{ field: 'inmate_id', message: `Inmate status is ${inmate.inmate_status}; only ACTIVE inmates can be transferred.` }]
      );
    }

    // Verify inmate currently belongs to the officer's originating prison
    const [activeCells] = await connection.query(
      `SELECT c.prison_id FROM cell_assignment ca
       JOIN cell c ON ca.cell_id = c.cell_id
       WHERE ca.inmate_id = ? AND ca.status = 'ACTIVE'
       LIMIT 1`,
      [inmate.inmate_id]
    );
    const [completedOut] = await connection.query(
      `SELECT to_prison_id FROM prison_transfer
       WHERE inmate_id = ? AND transfer_status = 'COMPLETED'
       ORDER BY COALESCE(scheduled_date, request_date) DESC, transfer_id DESC
       LIMIT 1`,
      [inmate.inmate_id]
    );

    const inmateInSourcePrison =
      inmate.prison_id === fromPrisonId || activeCells[0]?.prison_id === fromPrisonId;
    const movedAwayAlready =
      completedOut[0]?.to_prison_id &&
      completedOut[0].to_prison_id !== fromPrisonId &&
      inmate.prison_id === fromPrisonId;

    if (!inmateInSourcePrison || movedAwayAlready) {
      throw AppError.forbidden(
        'Cannot request transfer for an inmate who is not currently housed at your assigned prison.'
      );
    }

    // Prevent duplicate concurrent transfer requests for the same inmate
    const [openTransfers] = await connection.query(
      `SELECT transfer_id, transfer_reference, transfer_status
       FROM prison_transfer
       WHERE inmate_id = ? AND transfer_status IN ('PENDING', 'APPROVED', 'SCHEDULED', 'IN_TRANSIT')
       LIMIT 1 FOR UPDATE`,
      [inmate.inmate_id]
    );
    if (openTransfers.length > 0) {
      throw AppError.conflict(
        `Inmate already has an active transfer request (${openTransfers[0].transfer_reference} - ${openTransfers[0].transfer_status}).`,
        'DUPLICATE_TRANSFER_REQUEST',
        [{ field: 'inmate_id', message: `Active transfer ${openTransfers[0].transfer_reference} already exists.` }]
      );
    }

    const scheduledDate = transferData.scheduled_date || null;
    const requestDate = transferData.request_date || null;
    const transferStatus = TRANSFER_STATUSES.includes(String(transferData.transfer_status || 'PENDING').toUpperCase())
      ? String(transferData.transfer_status || 'PENDING').toUpperCase()
      : 'PENDING';

    const transferId = await generateNextCode('TRANSFER', connection);
    const transferReference = await generateUniqueTransferReference(connection, transferId);
    const priority = TRANSFER_PRIORITIES.includes(String(transferData.priority || 'MEDIUM').toUpperCase())
      ? String(transferData.priority || 'MEDIUM').toUpperCase()
      : 'MEDIUM';

    await connection.execute(
      `INSERT INTO prison_transfer (
        transfer_id, transfer_reference, inmate_id, from_prison_id, to_prison_id, destination,
        request_date, scheduled_date, transfer_reason, requested_by, transfer_status, priority, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CURDATE()), ?, ?, ?, ?, ?, ?)`,
      [
        transferId,
        transferReference,
        inmate.inmate_id,
        fromPrisonId,
        toPrisonId,
        destinationName,
        requestDate,
        scheduledDate,
        transferData.transfer_reason.trim(),
        officerCtx.staff_id,
        transferStatus,
        priority,
        transferData.remarks ? transferData.remarks.trim() : null
      ]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'TRANSFER_RECORDED',
      ipAddress,
      userAgent,
      details: {
        transferId,
        transferReference,
        inmateId: inmate.inmate_id,
        fromPrisonId,
        toPrisonId,
        destination: destinationName,
        transferStatus,
        priority,
        requestDate,
        scheduledDate,
        requestedBy: officerCtx.staff_id
      }
    });

    const created = await getTransferById(transferId, officerCtx.staff_id);
    return {
      ...created,
      transferId,
      transferReference,
      status: transferStatus
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Only an authorized approval authority may approve or reject PENDING transfers.
 * Standard Prison Officers do not have self-approval authority in the current JMS RBAC.
 */
async function rejectUnauthorizedApprovalAction() {
  throw AppError.forbidden(
    'Transfer authorization is restricted. Standard Prison Officers cannot approve or reject pending transfer requests.'
  );
}

async function scheduleTransfer({ transferId, scheduledDate, remarks, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const officerCtx = await resolveAuthenticatedOfficerPrison(staffUser.staffId, connection);
    const [rows] = await connection.query(
      'SELECT * FROM prison_transfer WHERE transfer_id = ? FOR UPDATE',
      [transferId]
    );
    if (rows.length === 0) throw AppError.notFound('Transfer record not found.');
    const transfer = rows[0];

    if (transfer.from_prison_id !== officerCtx.prison_id) {
      throw AppError.forbidden('Only an authorized officer at the originating prison can schedule this transfer.');
    }

    if (transfer.transfer_status !== 'APPROVED') {
      throw AppError.badRequest(
        `Only APPROVED transfers can be scheduled. Current status is ${transfer.transfer_status}.`
      );
    }

    const [[{ todayStr }]] = await connection.query("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS todayStr");
    if (scheduledDate < todayStr) {
      throw AppError.validation('Scheduled transfer date cannot be in the past.', [
        { field: 'scheduled_date', message: 'Scheduled date must be today or a future date.' }
      ]);
    }

    const updatedRemarks = remarks && remarks.trim()
      ? (transfer.remarks ? `${transfer.remarks}\n[Scheduled]: ${remarks.trim()}` : remarks.trim())
      : transfer.remarks;

    await connection.execute(
      `UPDATE prison_transfer
       SET transfer_status = 'SCHEDULED', scheduled_date = ?, remarks = ?
       WHERE transfer_id = ?`,
      [scheduledDate, updatedRemarks, transferId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'TRANSFER_SCHEDULED',
      ipAddress,
      userAgent,
      details: {
        transferId,
        transferReference: transfer.transfer_reference,
        scheduledDate,
        previousStatus: transfer.transfer_status,
        newStatus: 'SCHEDULED',
        staffId: officerCtx.staff_id
      }
    });

    return await getTransferById(transferId, officerCtx.staff_id);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function dispatchTransfer({ transferId, remarks, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const officerCtx = await resolveAuthenticatedOfficerPrison(staffUser.staffId, connection);
    const [rows] = await connection.query(
      'SELECT * FROM prison_transfer WHERE transfer_id = ? FOR UPDATE',
      [transferId]
    );
    if (rows.length === 0) throw AppError.notFound('Transfer record not found.');
    const transfer = rows[0];

    if (transfer.from_prison_id !== officerCtx.prison_id) {
      throw AppError.forbidden('Only an authorized officer at the originating prison can dispatch this inmate.');
    }

    if (transfer.transfer_status !== 'SCHEDULED') {
      throw AppError.badRequest(
        `Only SCHEDULED transfers can be dispatched. Current status is ${transfer.transfer_status}.`
      );
    }

    const [inmateRows] = await connection.query(
      'SELECT inmate_id, inmate_status, prison_id FROM inmate WHERE inmate_id = ? FOR UPDATE',
      [transfer.inmate_id]
    );
    if (inmateRows.length === 0 || inmateRows[0].inmate_status !== 'ACTIVE') {
      throw AppError.badRequest('Inmate is not active and cannot be dispatched.');
    }

    const updatedRemarks = remarks && remarks.trim()
      ? (transfer.remarks ? `${transfer.remarks}\n[Dispatched]: ${remarks.trim()}` : remarks.trim())
      : transfer.remarks;

    await connection.execute(
      `UPDATE prison_transfer
       SET transfer_status = 'IN_TRANSIT', remarks = ?
       WHERE transfer_id = ?`,
      [updatedRemarks, transferId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'TRANSFER_DISPATCHED',
      ipAddress,
      userAgent,
      details: {
        transferId,
        transferReference: transfer.transfer_reference,
        inmateId: transfer.inmate_id,
        fromPrisonId: transfer.from_prison_id,
        toPrisonId: transfer.to_prison_id,
        previousStatus: transfer.transfer_status,
        newStatus: 'IN_TRANSIT',
        staffId: officerCtx.staff_id
      }
    });

    return await getTransferById(transferId, officerCtx.staff_id);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function completeTransferArrival({ transferId, remarks, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const officerCtx = await resolveAuthenticatedOfficerPrison(staffUser.staffId, connection);
    const [rows] = await connection.query(
      'SELECT * FROM prison_transfer WHERE transfer_id = ? FOR UPDATE',
      [transferId]
    );
    if (rows.length === 0) throw AppError.notFound('Transfer record not found.');
    const transfer = rows[0];

    if (transfer.to_prison_id !== officerCtx.prison_id) {
      throw AppError.forbidden(
        'Only an authorized officer at the receiving prison can confirm arrival and complete this transfer.'
      );
    }

    if (transfer.transfer_status === 'COMPLETED') {
      throw AppError.conflict('This transfer has already been completed.');
    }

    if (transfer.transfer_status !== 'IN_TRANSIT') {
      throw AppError.badRequest(
        `Arrival can only be confirmed when transfer status is IN_TRANSIT. Current status is ${transfer.transfer_status}.`
      );
    }

    const [inmateRows] = await connection.query(
      'SELECT inmate_id, inmate_status, prison_id, cell_id FROM inmate WHERE inmate_id = ? FOR UPDATE',
      [transfer.inmate_id]
    );
    if (inmateRows.length === 0) {
      throw AppError.notFound('Transferred inmate record not found.');
    }
    if (inmateRows[0].inmate_status !== 'ACTIVE') {
      throw AppError.badRequest('Inmate record is not ACTIVE.');
    }

    // Close active cell assignments in the originating prison and update cell availability
    const [activeAssignments] = await connection.query(
      `SELECT ca.assignment_id, ca.cell_id
       FROM cell_assignment ca
       WHERE ca.inmate_id = ? AND ca.status = 'ACTIVE'
       FOR UPDATE`,
      [transfer.inmate_id]
    );

    if (activeAssignments.length > 0) {
      await connection.execute(
        `UPDATE cell_assignment
         SET status = 'ENDED', remarks = COALESCE(remarks, 'Ended upon inter-prison transfer completion')
         WHERE inmate_id = ? AND status = 'ACTIVE'`,
        [transfer.inmate_id]
      );

      for (const assign of activeAssignments) {
        if (!assign.cell_id) continue;
        const [[cellRow]] = await connection.query(
          'SELECT cell_id, capacity, status FROM cell WHERE cell_id = ? FOR UPDATE',
          [assign.cell_id]
        );
        if (cellRow && cellRow.status === 'FULL') {
          const [[{ occupied }]] = await connection.query(
            "SELECT COUNT(*) AS occupied FROM cell_assignment WHERE cell_id = ? AND status = 'ACTIVE'",
            [assign.cell_id]
          );
          if (Number(occupied) < Number(cellRow.capacity)) {
            await connection.execute("UPDATE cell SET status = 'AVAILABLE' WHERE cell_id = ?", [assign.cell_id]);
          }
        }
      }
    }

    // Relocate inmate to receiving prison and clear old cell reference (requires destination cell assignment separately)
    await connection.execute(
      'UPDATE inmate SET prison_id = ?, cell_id = NULL WHERE inmate_id = ?',
      [transfer.to_prison_id, transfer.inmate_id]
    );

    const updatedRemarks = remarks && remarks.trim()
      ? (transfer.remarks ? `${transfer.remarks}\n[Arrival Confirmed]: ${remarks.trim()}` : remarks.trim())
      : transfer.remarks;

    await connection.execute(
      `UPDATE prison_transfer
       SET transfer_status = 'COMPLETED', remarks = ?
       WHERE transfer_id = ?`,
      [updatedRemarks, transferId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'TRANSFER_COMPLETED',
      ipAddress,
      userAgent,
      details: {
        transferId,
        transferReference: transfer.transfer_reference,
        inmateId: transfer.inmate_id,
        fromPrisonId: transfer.from_prison_id,
        toPrisonId: transfer.to_prison_id,
        previousStatus: transfer.transfer_status,
        newStatus: 'COMPLETED',
        endedCellAssignments: activeAssignments.map(a => a.assignment_id),
        confirmedByStaffId: officerCtx.staff_id
      }
    });

    return await getTransferById(transferId, officerCtx.staff_id);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function cancelTransfer({ transferId, remarks, staffUser, ipAddress, userAgent }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const officerCtx = await resolveAuthenticatedOfficerPrison(staffUser.staffId, connection);
    const [rows] = await connection.query(
      'SELECT * FROM prison_transfer WHERE transfer_id = ? FOR UPDATE',
      [transferId]
    );
    if (rows.length === 0) throw AppError.notFound('Transfer record not found.');
    const transfer = rows[0];

    if (transfer.from_prison_id !== officerCtx.prison_id) {
      throw AppError.forbidden('Only an authorized officer at the originating prison can cancel this transfer.');
    }

    if (!['APPROVED', 'SCHEDULED'].includes(transfer.transfer_status)) {
      throw AppError.badRequest(
        `Only APPROVED or SCHEDULED transfers can be cancelled. Current status is ${transfer.transfer_status}.`
      );
    }

    const updatedRemarks = remarks && remarks.trim()
      ? (transfer.remarks ? `${transfer.remarks}\n[Cancelled]: ${remarks.trim()}` : remarks.trim())
      : transfer.remarks;

    await connection.execute(
      `UPDATE prison_transfer
       SET transfer_status = 'CANCELLED', remarks = ?
       WHERE transfer_id = ?`,
      [updatedRemarks, transferId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: staffUser.userId,
      actionType: 'TRANSFER_CANCELLED',
      ipAddress,
      userAgent,
      details: {
        transferId,
        transferReference: transfer.transfer_reference,
        previousStatus: transfer.transfer_status,
        newStatus: 'CANCELLED',
        staffId: officerCtx.staff_id
      }
    });

    return await getTransferById(transferId, officerCtx.staff_id);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function getInmateTransferHistory(inmateId, staffId) {
  const officerCtx = await resolveAuthenticatedOfficerPrison(staffId);
  const officerPrisonId = officerCtx.prison_id;

  const [inmateRows] = await pool.query(
    `SELECT i.inmate_id, i.inmate_number, i.full_name, i.prison_id
     FROM inmate i
     LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE i.inmate_id = ?
     LIMIT 1`,
    [inmateId]
  );

  if (inmateRows.length === 0) {
    throw AppError.notFound('Inmate record not found.');
  }

  const [scopeCheck] = await pool.query(
    `SELECT 1
     FROM inmate i
     LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
     LEFT JOIN cell c ON ca.cell_id = c.cell_id
     WHERE i.inmate_id = ? AND (i.prison_id = ? OR c.prison_id = ?)
     LIMIT 1`,
    [inmateId, officerPrisonId, officerPrisonId]
  );

  if (scopeCheck.length === 0) {
    throw AppError.forbidden('Access denied. You do not have permission to view transfer history for an inmate outside your prison.');
  }

  const [rows] = await pool.query(
    `${TRANSFER_SELECT_SQL}
     WHERE pt.inmate_id = ?
     ORDER BY pt.request_date DESC, pt.created_at DESC, pt.transfer_id DESC`,
    [inmateId]
  );

  return rows;
}

async function updateTransfer({ transferId, transferData, staffUser, ipAddress, userAgent }) {
  const existing = await getTransferById(transferId, staffUser.staffId);
  const officerCtx = await resolveAuthenticatedOfficerPrison(staffUser.staffId);
  const hasDestChange = Boolean(transferData.to_prison_id || transferData.destination);

  let nextToPrisonId = existing.to_prison_id;
  let nextDestinationName = existing.destination || existing.to_prison || null;
  if (hasDestChange) {
    const destPrison = await resolveDestinationPrison(
      pool,
      { toPrisonId: transferData.to_prison_id, destination: transferData.destination },
      existing.from_prison_id
    );
    nextToPrisonId = destPrison.prison_id;
    nextDestinationName = destPrison.prison_name;
  }

  const nextStatus = transferData.transfer_status
    ? String(transferData.transfer_status).toUpperCase()
    : existing.transfer_status;
  const nextPriority = transferData.priority
    ? String(transferData.priority).toUpperCase()
    : existing.priority;
  const nextRequestDate = transferData.request_date !== undefined
    ? (transferData.request_date || existing.request_date)
    : existing.request_date;
  const nextScheduledDate = transferData.scheduled_date !== undefined
    ? (transferData.scheduled_date || null)
    : existing.scheduled_date;
  const nextRemarks = transferData.remarks !== undefined
    ? (transferData.remarks || null)
    : existing.remarks;

  if (nextScheduledDate && nextRequestDate && String(nextScheduledDate).slice(0, 10) < String(nextRequestDate).slice(0, 10)) {
    throw AppError.validation('Scheduled transfer date cannot be earlier than the transfer date.', [
      { field: 'scheduled_date', message: 'Scheduled date must be on or after the transfer date.' }
    ]);
  }
  if (['HIGH', 'URGENT'].includes(nextPriority) && (!nextRemarks || nextRemarks.trim().length < 8)) {
    throw AppError.validation('Provide a clear explanation (at least 8 characters in remarks) for HIGH or URGENT priority transfers.', [
      { field: 'remarks', message: 'Remarks explanation is required for HIGH or URGENT priority.' }
    ]);
  }

  await pool.execute(
    `UPDATE prison_transfer
     SET to_prison_id = ?,
         destination = ?,
         request_date = ?,
         scheduled_date = ?,
         transfer_reason = ?,
         transfer_status = ?,
         priority = ?,
         remarks = ?
     WHERE transfer_id = ?`,
    [
      nextToPrisonId,
      nextDestinationName,
      nextRequestDate,
      nextScheduledDate,
      transferData.transfer_reason !== undefined ? transferData.transfer_reason.trim() : existing.transfer_reason,
      TRANSFER_STATUSES.includes(nextStatus) ? nextStatus : existing.transfer_status,
      TRANSFER_PRIORITIES.includes(nextPriority) ? nextPriority : existing.priority,
      nextRemarks,
      transferId
    ]
  );

  await logAuditEvent({
    userId: staffUser.userId,
    actionType: 'TRANSFER_UPDATED',
    ipAddress,
    userAgent,
    details: { transferId, updatedBy: officerCtx.staff_id, toPrisonId: nextToPrisonId, destination: nextDestinationName, transferStatus: nextStatus }
  });

  return getTransferById(transferId, officerCtx.staff_id);
}

module.exports = {
  TRANSFER_STATUSES,
  TRANSFER_PRIORITIES,
  getTransferLookups,
  getTransferStatistics,
  listTransfers,
  getTransferById,
  getInmateTransferHistory,
  requestTransfer,
  updateTransfer,
  rejectUnauthorizedApprovalAction,
  scheduleTransfer,
  dispatchTransfer,
  completeTransferArrival,
  cancelTransfer
};
