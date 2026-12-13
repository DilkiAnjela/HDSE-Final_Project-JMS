const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { issueActivationInvitation } = require('./activationService');
const { generateNextCode } = require('./idGeneratorService');
const AppError = require('../utils/AppError');

async function validatePrisonExists(executor, prisonId) {
  if (!prisonId) return null;
  const cleanPrisonId = String(prisonId).trim();
  const [rows] = await executor.query(
    'SELECT prison_id, prison_name, prison_code, status FROM prison WHERE prison_id = ?',
    [cleanPrisonId]
  );
  if (rows.length === 0) {
    throw AppError.badRequest(`Selected prison "${cleanPrisonId}" does not exist.`);
  }
  return rows[0];
}

async function revokeSessionsForUser(executor, userId) {
  if (!userId) return;
  try {
    await executor.execute(
      'DELETE FROM sessions WHERE data LIKE ? OR data LIKE ?',
      [`%"userId":"${userId}"%`, `%"userId":${userId}%`]
    );
  } catch (err) {
    console.warn('[StaffService] Could not revoke active sessions for user:', err.message);
  }
}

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

    const assignedPrisonId = staffData.prison_id && String(staffData.prison_id).trim() !== ''
      ? String(staffData.prison_id).trim()
      : null;

    if (assignedPrisonId) {
      await validatePrisonExists(connection, assignedPrisonId);
    }

    const staffStatus = staffData.status || 'ACTIVE';
    if (accountData && accountData.createAccount && staffStatus !== 'ACTIVE') {
      throw AppError.badRequest('Inactive or suspended staff members cannot receive an active login account.');
    }

    // Check duplicates cleanly before insertion
    const [dupStaff] = await connection.query(
      'SELECT staff_id FROM staff WHERE staff_number = ? OR NIC = ?',
      [staffData.staff_number.trim(), staffData.NIC.trim()]
    );
    if (dupStaff.length > 0) {
      throw AppError.conflict('A staff member with this staff number or NIC already exists.');
    }

    if (accountData && accountData.createAccount) {
      const [dupUser] = await connection.query(
        'SELECT user_id FROM useraccount WHERE username = ?',
        [accountData.username.trim()]
      );
      if (dupUser.length > 0) {
        throw AppError.conflict('Username already exists. Please choose another username.');
      }
    }

    // 1. Insert into staff
    const staffId = await generateNextCode('STAFF', connection);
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
        staffStatus
      ]
    );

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
        staffNumber: staffData.staff_number.trim(),
        fullName: staffData.full_name.trim(),
        prisonId: assignedPrisonId,
        accountCreated: Boolean(createdAccount),
        username: createdAccount?.username || null
      }
    });

    if (createdAccount) {
      await logAuditEvent({
        userId: adminUser?.userId || null,
        actionType: 'USER_ACCOUNT_CREATED',
        ipAddress,
        userAgent,
        details: {
          userId: createdAccount.userId,
          staffId,
          username: createdAccount.username,
          role: createdAccount.role
        }
      });
    }

    return {
      staffId,
      staffNumber: staffData.staff_number.trim(),
      prisonId: assignedPrisonId,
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
 * Lists staff members with search, filters, summary metrics, and pagination
 */
async function listStaff({
  search = '',
  prison_id = '',
  department = '',
  designation = '',
  status = '',
  accountAvailability = '',
  page = 1,
  limit = 10
}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * pageSize;

  let whereClauses = ['1=1'];
  const params = [];

  if (search && search.trim()) {
    whereClauses.push('(s.staff_id LIKE ? OR s.staff_number LIKE ? OR s.full_name LIKE ? OR s.NIC LIKE ? OR s.email LIKE ?)');
    const searchTerm = `%${search.trim()}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (prison_id && String(prison_id).trim()) {
    if (String(prison_id).trim() === 'UNASSIGNED') {
      whereClauses.push('s.prison_id IS NULL');
    } else {
      whereClauses.push('s.prison_id = ?');
      params.push(String(prison_id).trim());
    }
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
    params.push(status.trim().toUpperCase());
  }

  if (accountAvailability && accountAvailability.trim()) {
    const avail = accountAvailability.trim().toUpperCase();
    if (avail === 'HAS_ACCOUNT') {
      whereClauses.push('u.user_id IS NOT NULL');
    } else if (avail === 'NO_ACCOUNT') {
      whereClauses.push('u.user_id IS NULL');
    } else if (avail === 'ELIGIBLE') {
      whereClauses.push("u.user_id IS NULL AND s.status = 'ACTIVE'");
    } else if (avail === 'LOCKED') {
      whereClauses.push('u.locked_until IS NOT NULL AND u.locked_until > NOW()');
    } else if (['ACTIVE', 'SUSPENDED', 'DISABLED', 'PENDING_ACTIVATION', 'PENDING_MFA_SETUP'].includes(avail)) {
      whereClauses.push('u.account_status = ?');
      params.push(avail);
    }
  }

  const whereSql = whereClauses.join(' AND ');

  // Global summary metrics
  const [summaryRows] = await pool.query(`
    SELECT
      COUNT(*) AS totalStaff,
      SUM(CASE WHEN s.status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeStaff,
      SUM(CASE WHEN s.status = 'INACTIVE' THEN 1 ELSE 0 END) AS inactiveStaff,
      SUM(CASE WHEN s.status = 'SUSPENDED' THEN 1 ELSE 0 END) AS suspendedStaff,
      SUM(CASE WHEN u.user_id IS NULL THEN 1 ELSE 0 END) AS withoutAccountCount,
      SUM(CASE WHEN u.user_id IS NOT NULL AND u.account_status = 'ACTIVE' THEN 1 ELSE 0 END) AS withActiveAccountCount,
      SUM(CASE WHEN u.user_id IS NULL AND s.status = 'ACTIVE' THEN 1 ELSE 0 END) AS eligibleWithoutAccountCount
    FROM staff s
    LEFT JOIN useraccount u ON s.staff_id = u.staff_id
  `);

  // Count total matching filters
  const [countResult] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM staff s
     LEFT JOIN useraccount u ON s.staff_id = u.staff_id
     WHERE ${whereSql}`,
    params
  );
  const total = Number(countResult[0].total || 0);

  // Retrieve paginated records with joined prison and useraccount info
  const query = `
    SELECT 
      s.staff_id, s.staff_number, s.full_name, s.NIC, s.date_of_birth, s.gender,
      s.designation, s.department, s.prison_id, p.prison_name, p.prison_code,
      s.phone, s.email, s.date_joined, s.status AS employment_status,
      u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled,
      u.locked_until, TIMESTAMPDIFF(SECOND, NOW(), u.locked_until) AS lockout_remaining_seconds, u.last_login
    FROM staff s
    LEFT JOIN useraccount u ON s.staff_id = u.staff_id
    LEFT JOIN prison p ON s.prison_id = p.prison_id
    WHERE ${whereSql}
    ORDER BY s.staff_id DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await pool.query(query, [...params, pageSize, offset]);

  const sRow = summaryRows[0] || {};
  return {
    data: rows,
    summary: {
      totalStaff: Number(sRow.totalStaff || 0),
      activeStaff: Number(sRow.activeStaff || 0),
      inactiveStaff: Number(sRow.inactiveStaff || 0),
      suspendedStaff: Number(sRow.suspendedStaff || 0),
      withoutAccountCount: Number(sRow.withoutAccountCount || 0),
      withActiveAccountCount: Number(sRow.withActiveAccountCount || 0),
      eligibleWithoutAccountCount: Number(sRow.eligibleWithoutAccountCount || 0)
    },
    pagination: {
      total,
      page: pageNum,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize))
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
      s.designation, s.department, s.prison_id, p.prison_name, p.prison_code,
      s.phone, s.email, s.date_joined, s.status AS employment_status,
      u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled,
      u.locked_until, u.last_login, u.created_at AS account_created_at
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
 * Updates an existing staff record (including relevant prison_id and safe deactivation cascade)
 */
async function updateStaff(staffId, updateData, adminUser = null, ipAddress = null, userAgent = null) {
  const connection = await pool.getConnection();
  let previousPrisonId = null;
  let nextPrisonId = null;
  let statusTransitionedToInactive = false;
  let statusTransitionedToSuspended = false;

  try {
    await connection.beginTransaction();

    const [existing] = await connection.query('SELECT * FROM staff WHERE staff_id = ? FOR UPDATE', [staffId]);
    if (existing.length === 0) {
      await connection.rollback();
      return null;
    }

    const current = existing[0];
    previousPrisonId = current.prison_id || null;

    nextPrisonId = updateData.prison_id !== undefined
      ? (updateData.prison_id && String(updateData.prison_id).trim() !== '' ? String(updateData.prison_id).trim() : null)
      : current.prison_id;

    if (nextPrisonId) {
      await validatePrisonExists(connection, nextPrisonId);
    }

    const fullName = updateData.full_name !== undefined ? updateData.full_name.trim() : current.full_name;
    const nic = updateData.NIC !== undefined ? updateData.NIC.trim() : current.NIC;
    const dob = updateData.date_of_birth !== undefined ? updateData.date_of_birth : current.date_of_birth;
    const gender = updateData.gender !== undefined ? updateData.gender : current.gender;
    const designation = updateData.designation !== undefined ? updateData.designation.trim() : current.designation;
    const department = updateData.department !== undefined ? updateData.department.trim() : current.department;
    const phone = updateData.phone !== undefined ? (updateData.phone ? updateData.phone.trim() : null) : current.phone;
    const email = updateData.email !== undefined ? (updateData.email ? updateData.email.trim() : null) : current.email;
    const status = updateData.status !== undefined ? updateData.status : current.status;

    // Prevent admin from deactivating their own staff profile accidentally
    if (adminUser && adminUser.staffId === staffId && status !== 'ACTIVE') {
      throw AppError.badRequest('You cannot deactivate or suspend your own active administrator staff profile.');
    }

    // Check duplicate NIC on another staff record
    if (nic !== current.NIC) {
      const [dupNic] = await connection.query(
        'SELECT staff_id FROM staff WHERE NIC = ? AND staff_id <> ?',
        [nic, staffId]
      );
      if (dupNic.length > 0) {
        throw AppError.conflict('Another staff member is already registered with this NIC.');
      }
    }

    await connection.execute(
      `UPDATE staff SET 
        full_name = ?, NIC = ?, date_of_birth = ?, gender = ?,
        designation = ?, department = ?, prison_id = ?, phone = ?, email = ?, status = ?,
        updated_at = NOW()
       WHERE staff_id = ?`,
      [fullName, nic, dob, gender, designation, department, nextPrisonId, phone, email, status, staffId]
    );

    statusTransitionedToInactive = current.status !== 'INACTIVE' && status === 'INACTIVE';
    statusTransitionedToSuspended = current.status !== 'SUSPENDED' && status === 'SUSPENDED';

    // Ensure inactive/suspended staff cannot continue using an active user account or session
    if (status === 'INACTIVE' || status === 'SUSPENDED') {
      const [linkedAccounts] = await connection.query(
        'SELECT user_id, account_status FROM useraccount WHERE staff_id = ? FOR UPDATE',
        [staffId]
      );
      if (linkedAccounts.length > 0) {
        const linked = linkedAccounts[0];
        if (status === 'INACTIVE' && linked.account_status !== 'DISABLED') {
          await connection.execute(
            `UPDATE useraccount
             SET account_status = 'DISABLED', updated_at = NOW()
             WHERE user_id = ?`,
            [linked.user_id]
          );
        } else if (status === 'SUSPENDED' && !['DISABLED', 'SUSPENDED'].includes(linked.account_status)) {
          await connection.execute(
            `UPDATE useraccount
             SET account_status = 'SUSPENDED', updated_at = NOW()
             WHERE user_id = ?`,
            [linked.user_id]
          );
        }
        await revokeSessionsForUser(connection, linked.user_id);
      }
    }

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'STAFF_UPDATED',
    ipAddress,
    userAgent,
    details: { staffId, updatedFields: Object.keys(updateData) }
  });

  if (updateData.prison_id !== undefined && previousPrisonId !== nextPrisonId) {
    await logAuditEvent({
      userId: adminUser?.userId || null,
      actionType: 'STAFF_PRISON_CHANGED',
      ipAddress,
      userAgent,
      details: { staffId, previousPrisonId, newPrisonId: nextPrisonId }
    });
  }

  if (statusTransitionedToInactive || statusTransitionedToSuspended) {
    await logAuditEvent({
      userId: adminUser?.userId || null,
      actionType: 'STAFF_DEACTIVATED',
      ipAddress,
      userAgent,
      details: { staffId, newStatus: statusTransitionedToInactive ? 'INACTIVE' : 'SUSPENDED' }
    });
  }

  return await getStaffById(staffId);
}

/**
 * Safely deactivates a staff member without deleting historical or linked operational records
 */
async function deactivateStaff(staffId, adminUser = null, ipAddress = null, userAgent = null) {
  return updateStaff(staffId, { status: 'INACTIVE' }, adminUser, ipAddress, userAgent);
}

module.exports = {
  createStaffWithOptionalAccount,
  listStaff,
  getStaffById,
  updateStaff,
  deactivateStaff
};
