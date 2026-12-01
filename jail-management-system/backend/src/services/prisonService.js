'use strict';

const pool = require('../config/database');
const { generateNextCode } = require('./idGeneratorService');
const { resolveOfficerPrisonId } = require('./officerService');
const { logAuditEvent } = require('./auditService');
const AppError = require('../utils/AppError');

/**
 * Resolves prison list scoped by authenticated user's role & facility assignment.
 * SYSTEM_ADMIN sees all prisons; PRISON_OFFICER sees only their assigned prison.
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
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * pageSize;

  const whereClauses = ['1=1'];
  const params = [];

  if (authUser.role === 'PRISON_OFFICER') {
    const authorizedPrisonId = await resolveOfficerPrisonId(authUser.staffId);
    whereClauses.push('p.prison_id = ?');
    params.push(authorizedPrisonId);
  }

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
 * Retrieves a single prison record along with its live occupancy and cells.
 */
async function getPrisonById({ prisonId, authUser }) {
  if (authUser.role === 'PRISON_OFFICER') {
    const authorizedPrisonId = await resolveOfficerPrisonId(authUser.staffId);
    if (prisonId !== authorizedPrisonId) {
      throw AppError.forbidden('You are not authorized to access records for another prison.');
    }
  }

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
       COUNT(ca.assignment_id) AS currentOccupants
     FROM cell c
     LEFT JOIN cell_assignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
     WHERE c.prison_id = ?
     GROUP BY c.cell_id
     ORDER BY c.block, c.cell_number`,
    [prisonId]
  );

  const prison = rows[0];
  return {
    ...prison,
    capacity: Number(prison.capacity),
    currentOccupancy: Number(prison.currentOccupancy || 0),
    availableCapacity: Number(prison.availableCapacity || 0),
    cellCount: Number(prison.cellCount || 0),
    cells
  };
}

/**
 * Creates a new prison record (SYSTEM_ADMIN only).
 */
async function createPrison({ prisonData, authUser, ipAddress, userAgent }) {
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
 * Updates an existing prison record (SYSTEM_ADMIN any prison; PRISON_OFFICER own assigned prison only).
 */
async function updatePrison({ prisonId, prisonData, authUser, ipAddress, userAgent }) {
  if (authUser.role === 'PRISON_OFFICER') {
    const authorizedPrisonId = await resolveOfficerPrisonId(authUser.staffId);
    if (prisonId !== authorizedPrisonId) {
      throw AppError.forbidden('You are only authorized to update your assigned prison facility.');
    }
  }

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
  createPrison,
  updatePrison
};
