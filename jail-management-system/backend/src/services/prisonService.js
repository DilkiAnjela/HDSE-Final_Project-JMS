'use strict';

const pool = require('../config/database');
const { generateNextCode } = require('./idGeneratorService');
const { logAuditEvent } = require('./auditService');
const AppError = require('../utils/AppError');

function assertSystemAdmin(authUser) {
  if (!authUser || authUser.role !== 'SYSTEM_ADMIN') {
    throw AppError.forbidden('Only System Administrators are authorized to access prison master records.');
  }
}

/**
 * Lists all registered prisons with live occupancy and cell count metrics (SYSTEM_ADMIN only).
 */
async function listPrisons({
  authUser,
  search = '',
  status = '',
  prison_type = '',
  district = '',
  page = 1,
  limit = 20
}) {
  assertSystemAdmin(authUser);

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * pageSize;

  const whereClauses = ['1=1'];
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereClauses.push('(p.prison_code LIKE ? OR p.prison_name LIKE ? OR p.district LIKE ? OR p.address LIKE ?)');
    params.push(term, term, term, term);
  }

  if (status && status.trim()) {
    whereClauses.push('p.status = ?');
    params.push(status.trim().toUpperCase());
  }

  if (prison_type && prison_type.trim()) {
    whereClauses.push('p.prison_type = ?');
    params.push(prison_type.trim());
  }

  if (district && district.trim()) {
    whereClauses.push('p.district = ?');
    params.push(district.trim());
  }

  const whereSql = whereClauses.join(' AND ');

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM prison p WHERE ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT
       p.prison_id,
       p.prison_code,
       p.prison_name,
       p.prison_type,
       p.address,
       p.district,
       p.contact_number,
       p.capacity,
       p.status,
       (SELECT COUNT(*) FROM inmate i WHERE i.prison_id = p.prison_id AND i.inmate_status = 'ACTIVE') AS currentOccupancy,
       GREATEST(0, p.capacity - (SELECT COUNT(*) FROM inmate i WHERE i.prison_id = p.prison_id AND i.inmate_status = 'ACTIVE')) AS availableCapacity,
       (SELECT COUNT(*) FROM cell c WHERE c.prison_id = p.prison_id) AS cellCount
     FROM prison p
     WHERE ${whereSql}
     ORDER BY p.prison_id ASC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    data: rows.map(r => ({
      ...r,
      capacity: Number(r.capacity),
      currentOccupancy: Number(r.currentOccupancy || 0),
      availableCapacity: Number(r.availableCapacity || 0),
      cellCount: Number(r.cellCount || 0)
    })),
    pagination: {
      page: pageNum,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize))
    }
  };
}

/**
 * Retrieves a single prison record along with its live occupancy and linked cells (SYSTEM_ADMIN only).
 */
async function getPrisonById({ prisonId, authUser }) {
  assertSystemAdmin(authUser);

  const [rows] = await pool.query(
    `SELECT
       p.prison_id,
       p.prison_code,
       p.prison_name,
       p.prison_type,
       p.address,
       p.district,
       p.contact_number,
       p.capacity,
       p.status,
       (SELECT COUNT(*) FROM inmate i WHERE i.prison_id = p.prison_id AND i.inmate_status = 'ACTIVE') AS currentOccupancy,
       GREATEST(0, p.capacity - (SELECT COUNT(*) FROM inmate i WHERE i.prison_id = p.prison_id AND i.inmate_status = 'ACTIVE')) AS availableCapacity,
       (SELECT COUNT(*) FROM cell c WHERE c.prison_id = p.prison_id) AS cellCount
     FROM prison p
     WHERE p.prison_id = ?`,
    [prisonId]
  );

  if (rows.length === 0) return null;

  const [cells] = await pool.query(
    `SELECT
       c.cell_id, c.prison_id, c.block, c.floor, c.cell_number, c.cell_type,
       c.capacity, c.security_level, c.status, c.remarks,
       COUNT(ca.assignment_id) AS currentOccupants,
       GREATEST(0, c.capacity - COUNT(ca.assignment_id)) AS availableCapacity
     FROM cell c
     LEFT JOIN cell_assignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
     WHERE c.prison_id = ?
     GROUP BY c.cell_id
     ORDER BY c.block, c.floor, c.cell_number`,
    [prisonId]
  );

  const prison = rows[0];
  return {
    ...prison,
    capacity: Number(prison.capacity),
    currentOccupancy: Number(prison.currentOccupancy || 0),
    availableCapacity: Number(prison.availableCapacity || 0),
    cellCount: Number(prison.cellCount || 0),
    cells: cells.map(c => ({
      ...c,
      floor: Number(c.floor),
      capacity: Number(c.capacity),
      currentOccupants: Number(c.currentOccupants || 0),
      availableCapacity: Number(c.availableCapacity || 0)
    }))
  };
}

/**
 * Lists all prisons alongside their grouped cells and real-time cell occupancy metrics (SYSTEM_ADMIN only).
 */
async function listAllCellsByPrison({
  authUser,
  prisonId = '',
  search = '',
  status = '',
  securityLevel = ''
}) {
  assertSystemAdmin(authUser);

  const prisonWhere = ['1=1'];
  const prisonParams = [];
  if (prisonId && prisonId.trim()) {
    prisonWhere.push('p.prison_id = ?');
    prisonParams.push(prisonId.trim());
  }

  const [prisonRows] = await pool.query(
    `SELECT
       p.prison_id, p.prison_code, p.prison_name, p.prison_type, p.district, p.capacity, p.status,
       (SELECT COUNT(*) FROM inmate i WHERE i.prison_id = p.prison_id AND i.inmate_status = 'ACTIVE') AS currentOccupancy,
       GREATEST(0, p.capacity - (SELECT COUNT(*) FROM inmate i WHERE i.prison_id = p.prison_id AND i.inmate_status = 'ACTIVE')) AS availableCapacity
     FROM prison p
     WHERE ${prisonWhere.join(' AND ')}
     ORDER BY p.prison_id ASC`,
    prisonParams
  );

  const cellWhere = ['1=1'];
  const cellParams = [];

  if (prisonId && prisonId.trim()) {
    cellWhere.push('c.prison_id = ?');
    cellParams.push(prisonId.trim());
  }
  if (status && status.trim()) {
    cellWhere.push('c.status = ?');
    cellParams.push(status.trim().toUpperCase());
  }
  if (securityLevel && securityLevel.trim()) {
    cellWhere.push('c.security_level = ?');
    cellParams.push(securityLevel.trim().toUpperCase());
  }
  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    cellWhere.push('(c.cell_id LIKE ? OR c.cell_number LIKE ? OR c.block LIKE ? OR c.cell_type LIKE ? OR COALESCE(c.remarks, \'\') LIKE ? OR p.prison_name LIKE ? OR p.prison_code LIKE ?)');
    cellParams.push(term, term, term, term, term, term, term);
  }

  const [cellRows] = await pool.query(
    `SELECT
       c.cell_id, c.prison_id, c.block, c.floor, c.cell_number, c.cell_type,
       c.capacity, c.security_level, c.status, c.remarks,
       COUNT(ca.assignment_id) AS currentOccupants,
       GREATEST(0, c.capacity - COUNT(ca.assignment_id)) AS availableCapacity
     FROM cell c
     JOIN prison p ON c.prison_id = p.prison_id
     LEFT JOIN cell_assignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
     WHERE ${cellWhere.join(' AND ')}
     GROUP BY c.cell_id
     ORDER BY c.prison_id ASC, c.block ASC, c.floor ASC, c.cell_number ASC`,
    cellParams
  );

  const cellsByPrisonMap = new Map();
  let totalCellCapacity = 0;
  let totalCellOccupancy = 0;

  for (const rawCell of cellRows) {
    const cell = {
      ...rawCell,
      floor: Number(rawCell.floor),
      capacity: Number(rawCell.capacity),
      currentOccupants: Number(rawCell.currentOccupants || 0),
      availableCapacity: Number(rawCell.availableCapacity || 0)
    };
    totalCellCapacity += cell.capacity;
    totalCellOccupancy += cell.currentOccupants;

    if (!cellsByPrisonMap.has(cell.prison_id)) {
      cellsByPrisonMap.set(cell.prison_id, []);
    }
    cellsByPrisonMap.get(cell.prison_id).push(cell);
  }

  const hasCellFilter = Boolean(
    (status && status.trim()) ||
    (securityLevel && securityLevel.trim()) ||
    (search && search.trim())
  );

  const prisons = prisonRows
    .map((p) => {
      const prisonCells = cellsByPrisonMap.get(p.prison_id) || [];
      const cellCapacitySum = prisonCells.reduce((acc, c) => acc + c.capacity, 0);
      const cellOccupantsSum = prisonCells.reduce((acc, c) => acc + c.currentOccupants, 0);
      return {
        ...p,
        capacity: Number(p.capacity),
        currentOccupancy: Number(p.currentOccupancy || 0),
        availableCapacity: Number(p.availableCapacity || 0),
        cellCount: prisonCells.length,
        totalCellCapacity: cellCapacitySum,
        totalCellOccupants: cellOccupantsSum,
        totalCellAvailable: Math.max(0, cellCapacitySum - cellOccupantsSum),
        cells: prisonCells
      };
    })
    .filter((p) => !hasCellFilter || p.cells.length > 0);

  return {
    prisons,
    summary: {
      totalPrisons: prisons.length,
      totalCells: cellRows.length,
      totalCellCapacity,
      totalCellOccupancy,
      totalCellAvailable: Math.max(0, totalCellCapacity - totalCellOccupancy)
    }
  };
}

/**
 * Creates a new prison record (SYSTEM_ADMIN only).
 */
async function createPrison({ prisonData, authUser, ipAddress, userAgent }) {
  assertSystemAdmin(authUser);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const prisonId = await generateNextCode('PRISON', connection);
    const numSuffix = prisonId.replace(/^PRN/i, '').padStart(4, '0');
    const prisonCode = prisonData.prison_code
      ? prisonData.prison_code.trim().toUpperCase()
      : `PRIS-${numSuffix}`;

    const [dupCode] = await connection.query(
      'SELECT prison_id FROM prison WHERE LOWER(prison_code) = LOWER(?)',
      [prisonCode]
    );
    if (dupCode.length > 0) {
      throw AppError.conflict(`Prison code "${prisonCode}" already exists.`);
    }

    const prisonName = prisonData.prison_name.trim();
    const prisonType = prisonData.prison_type.trim();
    const address = prisonData.address.trim();
    const district = prisonData.district.trim();
    const contactNumber = prisonData.contact_number ? prisonData.contact_number.trim() : null;
    const capacity = Number(prisonData.capacity);
    const status = prisonData.status || 'ACTIVE';

    await connection.execute(
      `INSERT INTO prison (
        prison_id, prison_code, prison_name, prison_type, address, district,
        contact_number, capacity, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [prisonId, prisonCode, prisonName, prisonType, address, district, contactNumber, capacity, status]
    );

    await connection.commit();

    await logAuditEvent({
      userId: authUser.userId,
      actionType: 'PRISON_CREATED',
      ipAddress,
      userAgent,
      details: { prisonId, prisonCode, prisonName, prisonType, district, capacity, status }
    });

    return {
      prison_id: prisonId,
      prison_code: prisonCode,
      prison_name: prisonName,
      prison_type: prisonType,
      address,
      district,
      contact_number: contactNumber,
      capacity,
      status,
      currentOccupancy: 0,
      availableCapacity: capacity,
      cellCount: 0
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Updates an existing prison record (SYSTEM_ADMIN only).
 */
async function updatePrison({ prisonId, prisonData, authUser, ipAddress, userAgent }) {
  assertSystemAdmin(authUser);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      'SELECT * FROM prison WHERE prison_id = ? FOR UPDATE',
      [prisonId]
    );
    if (existingRows.length === 0) {
      throw AppError.notFound('Prison record not found.');
    }
    const existing = existingRows[0];

    // Enforce prison_code immutability for Prison Officers; allow SYSTEM_ADMIN to keep or update uniquely
    let finalPrisonCode = existing.prison_code;
    if (prisonData.prison_code && prisonData.prison_code.trim().toUpperCase() !== existing.prison_code.toUpperCase()) {
      if (authUser.role !== 'SYSTEM_ADMIN') {
        throw AppError.forbidden('Only a System Administrator can modify an institutional prison code.');
      }
      finalPrisonCode = prisonData.prison_code.trim().toUpperCase();
      const [dupCode] = await connection.query(
        'SELECT prison_id FROM prison WHERE LOWER(prison_code) = LOWER(?) AND prison_id <> ?',
        [finalPrisonCode, prisonId]
      );
      if (dupCode.length > 0) {
        throw AppError.conflict(`Prison code "${finalPrisonCode}" is already assigned to another facility.`);
      }
    }

    // Active inmate occupancy protection before changing capacity or deactivating/closing prison
    const [occRows] = await connection.query(
      `SELECT COUNT(*) AS occ FROM inmate WHERE prison_id = ? AND inmate_status = 'ACTIVE' FOR UPDATE`,
      [prisonId]
    );
    const currentOccupancy = Number(occRows[0]?.occ || 0);

    const [cellCountRows] = await connection.query(
      'SELECT COUNT(*) AS cnt FROM cell WHERE prison_id = ?',
      [prisonId]
    );
    const cellCount = Number(cellCountRows[0]?.cnt || 0);

    const prisonName = prisonData.prison_name.trim();
    const prisonType = prisonData.prison_type.trim();
    const address = prisonData.address.trim();
    const district = prisonData.district.trim();
    const contactNumber = prisonData.contact_number !== undefined
      ? (prisonData.contact_number ? prisonData.contact_number.trim() : null)
      : existing.contact_number;
    const capacity = Number(prisonData.capacity);
    const status = prisonData.status || existing.status;

    if (capacity < currentOccupancy) {
      throw AppError.conflict(
        `Cannot reduce prison capacity to ${capacity} because ${currentOccupancy} active inmate(s) are currently housed here.`
      );
    }

    if (currentOccupancy > 0 && status !== 'ACTIVE') {
      throw AppError.conflict(
        `Cannot set prison status to ${status} while ${currentOccupancy} active inmate(s) remain assigned to this facility.`
      );
    }

    await connection.execute(
      `UPDATE prison
       SET prison_code = ?, prison_name = ?, prison_type = ?, address = ?,
           district = ?, contact_number = ?, capacity = ?, status = ?
       WHERE prison_id = ?`,
      [finalPrisonCode, prisonName, prisonType, address, district, contactNumber, capacity, status, prisonId]
    );

    await connection.commit();

    await logAuditEvent({
      userId: authUser.userId,
      actionType: 'PRISON_UPDATED',
      ipAddress,
      userAgent,
      details: { prisonId, prisonCode: finalPrisonCode, prisonName, prisonType, district, capacity, status }
    });

    return {
      prison_id: prisonId,
      prison_code: finalPrisonCode,
      prison_name: prisonName,
      prison_type: prisonType,
      address,
      district,
      contact_number: contactNumber,
      capacity,
      status,
      currentOccupancy,
      availableCapacity: Math.max(0, capacity - currentOccupancy),
      cellCount
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  listPrisons,
  getPrisonById,
  listAllCellsByPrison,
  createPrison,
  updatePrison
};
