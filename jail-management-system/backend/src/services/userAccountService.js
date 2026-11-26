const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { issueActivationInvitation } = require('./activationService');
const { ALL_ROLES, ACCOUNT_STATUS } = require('../config/security');
const { generateNextCode } = require('./idGeneratorService');

/**
 * Creates a login useraccount for an existing staff member
 */
async function createAccountForExistingStaff({ staffId, username, role, adminUser, ipAddress, userAgent }) {
  // 1. Verify staff exists
  const [staffRows] = await pool.execute('SELECT * FROM staff WHERE staff_id = ?', [staffId]);
  if (staffRows.length === 0) {
    const error = new Error('Staff member not found');
    error.statusCode = 404;
    throw error;
  }
  const staff = staffRows[0];

  // 2. Verify staff doesn't already have an account
  const [existingAcc] = await pool.execute('SELECT user_id FROM useraccount WHERE staff_id = ?', [staffId]);
  if (existingAcc.length > 0) {
    const error = new Error('This staff member already has an assigned user account');
    error.statusCode = 409;
    throw error;
  }

  // 3. Verify username uniqueness
  const [existingUser] = await pool.execute('SELECT user_id FROM useraccount WHERE username = ?', [username.trim()]);
  if (existingUser.length > 0) {
    const error = new Error('Username already exists. Please choose a different username.');
    error.statusCode = 409;
    throw error;
  }

  // 4. Generate unique user_code and insert useraccount with PENDING_ACTIVATION
  const userCode = await generateNextCode('USER_ACCOUNT');
  const [userRes] = await pool.execute(
    `INSERT INTO useraccount (
      user_code, staff_id, username, password_hash, role,
      two_factor_enabled, two_factor_secret_encrypted,
      failed_login_attempts, locked_until, account_status, created_at
    ) VALUES (?, ?, ?, NULL, ?, 0, NULL, 0, NULL, 'PENDING_ACTIVATION', NOW())`,
    [userCode, staffId, username.trim(), role]
  );

  const userId = userRes.insertId;

  // 5. Send activation email if staff email exists
  let emailResult = null;
  if (staff.email) {
    try {
      emailResult = await issueActivationInvitation({
        userId,
        email: staff.email,
        fullName: staff.full_name,
        username: username.trim()
      });
    } catch (err) {
      console.error('Failed to send activation email:', err.message);
      emailResult = { success: false, error: err.message, emailDelivered: false };
    }
  }

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'USER_ACCOUNT_CREATED',
    ipAddress,
    userAgent,
    details: { userId, staffId, username: username.trim(), role }
  });

  return {
    userId,
    staffId,
    username: username.trim(),
    role,
    accountStatus: 'PENDING_ACTIVATION',
    activationInvitation: emailResult ? {
      success: emailResult.success,
      emailDelivered: Boolean(emailResult.emailDelivered),
      outboxId: emailResult.outboxId
    } : null
  };
}

/**
 * Lists user accounts with staff details and safe fields only (no hashes or secrets)
 */
async function listUserAccounts({ search = '', role = '', status = '', page = 1, limit = 10 }) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * pageSize;

  let whereClauses = ['1=1'];
  const params = [];

  if (search && search.trim()) {
    whereClauses.push('(u.username LIKE ? OR s.staff_number LIKE ? OR s.full_name LIKE ? OR s.email LIKE ?)');
    const searchTerm = `%${search.trim()}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (role && role.trim()) {
    whereClauses.push('u.role = ?');
    params.push(role.trim());
  }

  if (status && status.trim()) {
    whereClauses.push('u.account_status = ?');
    params.push(status.trim());
  }

  const whereSql = whereClauses.join(' AND ');

  const [countRes] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM useraccount u 
     JOIN staff s ON u.staff_id = s.staff_id 
     WHERE ${whereSql}`,
    params
  );
  const total = countRes[0].total;

  const query = `
    SELECT 
      u.user_id, u.user_code, u.staff_id, u.username, u.role, u.account_status,
      u.two_factor_enabled, u.failed_login_attempts, u.locked_until,
      u.last_login, u.created_at, u.updated_at,
      s.staff_number, s.full_name, s.NIC, s.designation, s.department, s.prison_id, p.prison_name, s.email, s.phone,
      s.status AS employment_status
    FROM useraccount u
    JOIN staff s ON u.staff_id = s.staff_id
    LEFT JOIN prison p ON s.prison_id = p.prison_id
    WHERE ${whereSql}
    ORDER BY u.created_at DESC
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
 * Retrieves account by ID
 */
async function getUserAccountById(userId) {
  const [rows] = await pool.query(
    `SELECT 
      u.user_id, u.user_code, u.staff_id, u.username, u.role, u.account_status,
      u.two_factor_enabled, u.failed_login_attempts, u.locked_until,
      u.last_login, u.created_at, u.updated_at,
      s.staff_number, s.full_name, s.NIC, s.designation, s.department, s.email, s.phone,
      s.status AS employment_status
    FROM useraccount u
    JOIN staff s ON u.staff_id = s.staff_id
    WHERE u.user_id = ?`,
    [userId]
  );

  if (rows.length === 0) return null;
  return rows[0];
}

/**
 * Updates role of a user account
 */
async function updateUserRole(userId, newRole, adminUser, ipAddress, userAgent) {
  if (!ALL_ROLES.includes(newRole)) {
    const error = new Error('Invalid role specified');
    error.statusCode = 400;
    throw error;
  }

  // Prevent admin from removing their own admin privileges by accident
  if (adminUser && adminUser.userId === Number(userId) && newRole !== 'SYSTEM_ADMIN') {
    const error = new Error('You cannot demote your own active administrator account');
    error.statusCode = 400;
    throw error;
  }

  await pool.execute('UPDATE useraccount SET role = ?, updated_at = NOW() WHERE user_id = ?', [newRole, userId]);

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'USER_ROLE_CHANGED',
    ipAddress,
    userAgent,
    details: { targetUserId: userId, newRole }
  });

  return await getUserAccountById(userId);
}

/**
 * Updates status of a user account (e.g. DISABLED, ACTIVE, or unlock)
 */
async function updateUserStatus(userId, { account_status, unlock = false }, adminUser, ipAddress, userAgent) {
  // Fetch current user account state to validate transition
  const currentUser = await getUserAccountById(userId);
  if (!currentUser) {
    const error = new Error('User account not found');
    error.statusCode = 404;
    throw error;
  }

  // Prevent admin from disabling their own account
  if (adminUser && adminUser.userId === Number(userId) && account_status === 'DISABLED') {
    const error = new Error('You cannot disable your own active administrator account');
    error.statusCode = 400;
    throw error;
  }

  // Prevent admin approval from bypassing password creation or MFA enrollment
  if (account_status === 'ACTIVE') {
    const [authDetails] = await pool.query(
      'SELECT password_hash, two_factor_enabled FROM useraccount WHERE user_id = ?',
      [userId]
    );
    const acc = authDetails[0];
    if (!acc || !acc.password_hash || acc.two_factor_enabled !== 1) {
      const error = new Error(
        'Account cannot be set directly to ACTIVE before completing password setup and Google Authenticator MFA enrollment. Please use Resend Activation Invitation.'
      );
      error.statusCode = 400;
      throw error;
    }
  }

  if (account_status && !Object.values(ACCOUNT_STATUS).includes(account_status)) {
    const error = new Error('Invalid account status');
    error.statusCode = 400;
    throw error;
  }

  let updateFields = [];
  const params = [];

  if (account_status) {
    updateFields.push('account_status = ?');
    params.push(account_status);
  }

  if (unlock) {
    updateFields.push('failed_login_attempts = 0', 'locked_until = NULL');
  }

  if (updateFields.length === 0) {
    return await getUserAccountById(userId);
  }

  updateFields.push('updated_at = NOW()');
  const sql = `UPDATE useraccount SET ${updateFields.join(', ')} WHERE user_id = ?`;
  params.push(userId);

  await pool.execute(sql, params);

  // If disabling account, immediately revoke all active sessions for this user
  if (account_status === 'DISABLED') {
    try {
      await pool.execute(
        'DELETE FROM sessions WHERE data LIKE ?',
        [`%"userId":${userId}%`]
      );
    } catch (sessionErr) {
      console.warn('[UserAccountService] Could not revoke sessions for disabled user:', sessionErr.message);
    }
  }

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'USER_STATUS_CHANGED',
    ipAddress,
    userAgent,
    details: { targetUserId: userId, account_status, unlocked: unlock }
  });

  return await getUserAccountById(userId);
}

/**
 * Resends activation invitation email
 */
async function resendActivationInvitation(userId, adminUser, ipAddress, userAgent) {
  const account = await getUserAccountById(userId);
  if (!account) {
    const error = new Error('User account not found');
    error.statusCode = 404;
    throw error;
  }

  if (account.account_status !== 'PENDING_ACTIVATION' && account.account_status !== 'PENDING_MFA_SETUP') {
    const error = new Error('Account is already active. Send password reset instead.');
    error.statusCode = 400;
    throw error;
  }

  if (!account.email) {
    const error = new Error('No email address registered for this staff member.');
    error.statusCode = 400;
    throw error;
  }

  const result = await issueActivationInvitation({
    userId: account.user_id,
    email: account.email,
    fullName: account.full_name,
    username: account.username
  });

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'ACTIVATION_INVITATION_RESENT',
    ipAddress,
    userAgent,
    details: { targetUserId: userId, recipient: account.email }
  });

  return {
    success: result.success,
    emailDelivered: Boolean(result.emailDelivered),
    outboxId: result.outboxId
  };
}

/**
 * Resets MFA for an account (initiates re-enrollment)
 */
async function initiateMfaRecoveryByAdmin(userId, adminUser, ipAddress, userAgent) {
  const account = await getUserAccountById(userId);
  if (!account) {
    const error = new Error('User account not found');
    error.statusCode = 404;
    throw error;
  }

  // Reset MFA secret and status
  await pool.execute(
    `UPDATE useraccount 
     SET two_factor_enabled = 0, two_factor_secret_encrypted = NULL, account_status = 'PENDING_MFA_SETUP', updated_at = NOW()
     WHERE user_id = ?`,
    [userId]
  );

  // Invalidate any recovery codes
  await pool.execute('UPDATE mfa_recovery_codes SET is_used = 1 WHERE user_id = ?', [userId]);

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'MFA_RESET_BY_ADMIN',
    ipAddress,
    userAgent,
    details: { targetUserId: userId }
  });

  return { success: true, message: 'Two-factor authentication has been reset. Staff member will be prompted to re-enroll MFA.' };
}

module.exports = {
  createAccountForExistingStaff,
  listUserAccounts,
  getUserAccountById,
  updateUserRole,
  updateUserStatus,
  resendActivationInvitation,
  initiateMfaRecoveryByAdmin
};
