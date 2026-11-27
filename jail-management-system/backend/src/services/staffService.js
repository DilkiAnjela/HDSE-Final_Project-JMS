const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { issueActivationInvitation } = require('./activationService');
const { generateNextCode } = require('./idGeneratorService');

/**
 * Creates a staff record and optionally creates a linked login user account
 * @param {Object} params
 */
async function createStaffWithOptionalAccount({
  staffData,
  accountData = null,
  adminUser = null,
  ipAddress = null,
  userAgent = null
}) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Insert into staff
    const staffId = await generateNextCode('STAFF', connection);
    const assignedPrisonId = staffData.prison_id || 'PRN001';
    await connection.execute(
      `INSERT INTO staff (
        staff_id, staff_number, full_name, NIC, date_of_birth, gender,
        designation, department, prison_id, phone, email, date_joined, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        staffId,
        staffData.staff_number.trim(),
        staffData.full_name.trim(),
        staffData.NIC.trim(),
        staffData.date_of_birth,
        staffData.gender,
        staffData.designation.trim(),
        staffData.department.trim(),
        assignedPrisonId,
        staffData.phone ? staffData.phone.trim() : null,
        staffData.email ? staffData.email.trim() : null,
        staffData.date_joined,
        staffData.status || 'ACTIVE'
      ]
    );

    // Link in prisonstaff junction
    try {
      await connection.execute(
        'INSERT IGNORE INTO prisonstaff (prison_id, staff_id) VALUES (?, ?)',
        [assignedPrisonId, staffId]
      );
    } catch (juncErr) {
      console.warn('[StaffService] prisonstaff junction notice:', juncErr.message);
    }

    let createdAccount = null;

    // 2. Insert into useraccount if requested
    if (accountData && accountData.createAccount) {
      const userId = await generateNextCode('USER_ACCOUNT', connection);
      await connection.execute(
        `INSERT INTO useraccount (
          user_id, user_code, staff_id, username, password_hash, role,
          two_factor_enabled, two_factor_secret_encrypted,
          failed_login_attempts, locked_until, account_status, created_at
        ) VALUES (?, ?, ?, ?, NULL, ?, 0, NULL, 0, NULL, 'PENDING_ACTIVATION', NOW())`,
        [
          userId,
          userId,
          staffId,
          accountData.username.trim(),
          accountData.role
        ]
      );

      createdAccount = {
        userId,
        username: accountData.username.trim(),
        role: accountData.role,
        accountStatus: 'PENDING_ACTIVATION'
      };
    }

    await connection.commit();

    // 3. Post-commit: Issue activation email if account was created and email is provided
    let invitationResult = null;
    if (createdAccount && staffData.email) {
      try {
        invitationResult = await issueActivationInvitation({
          userId: createdAccount.userId,
          email: staffData.email.trim(),
          fullName: staffData.full_name.trim(),
          username: createdAccount.username
        });
      } catch (emailErr) {
        console.error('Failed to dispatch activation email after user creation:', emailErr.message);
        invitationResult = {
          success: false,
          error: emailErr.message,
          emailDelivered: false
        };
      }
    }

    // 4. Audit Log
    await logAuditEvent({
      userId: adminUser?.userId || null,
      actionType: 'STAFF_CREATED',
      ipAddress,
      userAgent,
      details: {
        staffId,
        staffNumber: staffData.staff_number,
        fullName: staffData.full_name,
        accountCreated: Boolean(createdAccount),
        username: createdAccount?.username || null
      }
    });

    return {
      staffId,
      staffNumber: staffData.staff_number,
      account: createdAccount,
      activationInvitation: invitationResult ? {
        success: invitationResult.success,
        emailDelivered: Boolean(invitationResult.emailDelivered),
        outboxId: invitationResult.outboxId
      } : null
    };

  } catch (error) {
    if (connection) await connection.rollback();
    throw error;
  } finally {
    if (connection) connection.release();
  }
}

/**
 * Lists staff members with search, filters, and pagination
 */
async function listStaff({
  search = '',
  department = '',
  designation = '',
  status = '',
  page = 1,
  limit = 10
}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * pageSize;

  let whereClauses = ['1=1'];
  const params = [];

  if (search && search.trim()) {
    whereClauses.push('(s.staff_number LIKE ? OR s.full_name LIKE ? OR s.NIC LIKE ? OR s.email LIKE ?)');
    const searchTerm = `%${search.trim()}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (department && department.trim()) {
    whereClauses.push('s.department = ?');
    params.push(department.trim());
  }

  if (designation && designation.trim()) {
    whereClauses.push('s.designation = ?');
    params.push(designation.trim());
  }

  if (status && status.trim()) {
    whereClauses.push('s.status = ?');
    params.push(status.trim());
  }

  const whereSql = whereClauses.join(' AND ');

  // Count total matching
  const [countResult] = await pool.query(
    `SELECT COUNT(*) AS total FROM staff s WHERE ${whereSql}`,
    params
  );
  const total = countResult[0].total;

  // Retrieve paginated records with joined useraccount info
  const query = `
    SELECT 
      s.staff_id, s.staff_number, s.full_name, s.NIC, s.date_of_birth, s.gender,
      s.designation, s.department, s.prison_id, p.prison_name, s.phone, s.email, s.date_joined, s.status AS employment_status,
      u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled, u.last_login
    FROM staff s
    LEFT JOIN useraccount u ON s.staff_id = u.staff_id
    LEFT JOIN prison p ON s.prison_id = p.prison_id
    WHERE ${whereSql}
    ORDER BY s.staff_id DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await pool.query(query, [...params, pageSize, offset]);

  return {
    data: rows,
    pagination: {
      total,
      page: pageNum,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

/**
 * Retrieves a single staff member by staff_id
 */
async function getStaffById(staffId) {
  const [rows] = await pool.query(
    `SELECT 
      s.staff_id, s.staff_number, s.full_name, s.NIC, s.date_of_birth, s.gender,
      s.designation, s.department, s.prison_id, p.prison_name, s.phone, s.email, s.date_joined, s.status AS employment_status,
      u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled, u.last_login, u.created_at AS account_created_at
    FROM staff s
    LEFT JOIN useraccount u ON s.staff_id = u.staff_id
    LEFT JOIN prison p ON s.prison_id = p.prison_id
    WHERE s.staff_id = ?`,
    [staffId]
  );

  if (rows.length === 0) return null;
  return rows[0];
}

/**
 * Updates an existing staff record
 */
async function updateStaff(staffId, updateData, adminUser = null, ipAddress = null, userAgent = null) {
  const [existing] = await pool.execute('SELECT * FROM staff WHERE staff_id = ?', [staffId]);
  if (existing.length === 0) return null;

  const current = existing[0];

  const fullName = updateData.full_name !== undefined ? updateData.full_name.trim() : current.full_name;
  const nic = updateData.NIC !== undefined ? updateData.NIC.trim() : current.NIC;
  const dob = updateData.date_of_birth !== undefined ? updateData.date_of_birth : current.date_of_birth;
  const gender = updateData.gender !== undefined ? updateData.gender : current.gender;
  const designation = updateData.designation !== undefined ? updateData.designation.trim() : current.designation;
  const department = updateData.department !== undefined ? updateData.department.trim() : current.department;
  const phone = updateData.phone !== undefined ? (updateData.phone ? updateData.phone.trim() : null) : current.phone;
  const email = updateData.email !== undefined ? (updateData.email ? updateData.email.trim() : null) : current.email;
  const status = updateData.status !== undefined ? updateData.status : current.status;

  await pool.execute(
    `UPDATE staff SET 
      full_name = ?, NIC = ?, date_of_birth = ?, gender = ?,
      designation = ?, department = ?, phone = ?, email = ?, status = ?
     WHERE staff_id = ?`,
    [fullName, nic, dob, gender, designation, department, phone, email, status, staffId]
  );

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'STAFF_UPDATED',
    ipAddress,
    userAgent,
    details: { staffId, updatedFields: Object.keys(updateData) }
  });

  return await getStaffById(staffId);
}

module.exports = {
  createStaffWithOptionalAccount,
  listStaff,
  getStaffById,
  updateStaff
};
