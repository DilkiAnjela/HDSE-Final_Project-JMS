const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { issueActivationInvitation } = require('./activationService');
const recoveryService = require('./recoveryService');
const { ALL_ROLES, ACCOUNT_STATUS } = require('../config/security');
const { generateNextCode } = require('./idGeneratorService');

async function revokeSessionsForUser(userId) {
  if (!userId) return;
  try {
    await pool.execute(
      'DELETE FROM sessions WHERE data LIKE ? OR data LIKE ?',
      [`%"userId":"${userId}"%`, `%"userId":${userId}%`]
    );
  } catch (sessionErr) {
    console.warn('[UserAccountService] Could not revoke sessions:', sessionErr.message);
  }
}

/**
 * Creates a login useraccount for an existing eligible active staff member (SYSTEM_ADMIN ONLY)
 */
async function createAccountForExistingStaff({ staffId, username, role, adminUser, ipAddress, userAgent }) {
  // 0. Strict SYSTEM_ADMIN-only enforcement (defense-in-depth)
  if (!adminUser) {
    const error = new Error('Authentication required.');
    error.statusCode = 401;
    throw error;
  }

  if (adminUser.role !== 'SYSTEM_ADMIN') {
    const error = new Error('Only System Administrators are authorized to create user accounts and grant system access.');
    error.statusCode = 403;
    throw error;
  }

  // 1. Verify staff exists and is ACTIVE
  const [staffRows] = await pool.execute('SELECT * FROM staff WHERE staff_id = ?', [staffId]);
  if (staffRows.length === 0) {
    const error = new Error('Staff member not found');
    error.statusCode = 404;
    throw error;
  }
  const staff = staffRows[0];

  if (staff.status !== 'ACTIVE') {
    const error = new Error('Only active staff members are eligible for user account creation.');
    error.statusCode = 400;
    throw error;
  }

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

  // 4. Generate unique user_id and insert useraccount with PENDING_ACTIVATION
  const userId = await generateNextCode('USER_ACCOUNT');
  await pool.execute(
    `INSERT INTO useraccount (
      user_id, user_code, staff_id, username, password_hash, role,
      two_factor_enabled, two_factor_secret_encrypted,
      failed_login_attempts, locked_until, account_status, created_at
    ) VALUES (?, ?, ?, ?, NULL, ?, 0, NULL, 0, NULL, 'PENDING_ACTIVATION', NOW())`,
    [userId, userId, staffId, username.trim(), role]
  );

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
    details: { userId, staffId, prisonId: staff.prison_id || null, username: username.trim(), role }
  });

  if (role === 'SYSTEM_ADMIN') {
    await logAuditEvent({
      userId: adminUser?.userId || null,
      actionType: 'PRIVILEGED_ADMIN_ACCOUNT_CREATED',
      ipAddress,
      userAgent,
      details: { userId, staffId, username: username.trim(), role }
    });
  }

  return {
    userId,
    staffId,
    prisonId: staff.prison_id || null,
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
 * Lists eligible active staff members who do not yet have a login account
 */
async function listEligibleStaff({ search = '', prison_id = '' } = {}) {
  const whereClauses = ["u.user_id IS NULL", "s.status = 'ACTIVE'"];
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereClauses.push('(s.staff_id LIKE ? OR s.staff_number LIKE ? OR s.full_name LIKE ? OR s.designation LIKE ? OR s.department LIKE ?)');
    params.push(term, term, term, term, term);
  }

  if (prison_id && String(prison_id).trim()) {
    whereClauses.push('s.prison_id = ?');
    params.push(String(prison_id).trim());
  }

  const [rows] = await pool.query(
    `SELECT
       s.staff_id, s.staff_number, s.full_name, s.NIC, s.designation, s.department,
       s.prison_id, p.prison_name, p.prison_code, s.email, s.phone, s.status AS employment_status
     FROM staff s
     LEFT JOIN useraccount u ON s.staff_id = u.staff_id
     LEFT JOIN prison p ON s.prison_id = p.prison_id
     WHERE ${whereClauses.join(' AND ')}
     ORDER BY s.full_name ASC`,
    params
  );

  return rows;
}

/**
 * Lists user accounts with staff details, joined prison info, summary counts, and safe fields only
 */
async function listUserAccounts({ search = '', role = '', status = '', prison_id = '', page = 1, limit = 10 }) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * pageSize;

  let whereClauses = ['1=1'];
  const params = [];

  if (search && search.trim()) {
    whereClauses.push('(u.user_id LIKE ? OR u.username LIKE ? OR s.staff_number LIKE ? OR s.full_name LIKE ? OR s.email LIKE ?)');
    const searchTerm = `%${search.trim()}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (role && role.trim()) {
    whereClauses.push('u.role = ?');
    params.push(role.trim());
  }

  if (status && status.trim()) {
    const cleanStatus = status.trim().toUpperCase();
    if (cleanStatus === 'LOCKED') {
      whereClauses.push('u.locked_until IS NOT NULL AND u.locked_until > NOW()');
    } else {
      whereClauses.push('u.account_status = ?');
      params.push(cleanStatus);
    }
  }

  if (prison_id && String(prison_id).trim()) {
    if (String(prison_id).trim() === 'UNASSIGNED') {
      whereClauses.push('s.prison_id IS NULL');
    } else {
      whereClauses.push('s.prison_id = ?');
      params.push(String(prison_id).trim());
    }
  }

  const whereSql = whereClauses.join(' AND ');

  const [summaryRows] = await pool.query(`
    SELECT
      COUNT(*) AS totalAccounts,
      SUM(CASE WHEN u.account_status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeAccounts,
      SUM(CASE WHEN u.account_status = 'SUSPENDED' THEN 1 ELSE 0 END) AS suspendedAccounts,
      SUM(CASE WHEN u.locked_until IS NOT NULL AND u.locked_until > NOW() THEN 1 ELSE 0 END) AS lockedAccounts,
      SUM(CASE WHEN u.account_status = 'DISABLED' THEN 1 ELSE 0 END) AS disabledAccounts,
      SUM(CASE WHEN u.account_status IN ('PENDING_ACTIVATION', 'PENDING_MFA_SETUP') THEN 1 ELSE 0 END) AS pendingAccounts
    FROM useraccount u
  `);

  const [eligibleCountRows] = await pool.query(`
    SELECT COUNT(*) AS cnt
    FROM staff s
    LEFT JOIN useraccount u ON s.staff_id = u.staff_id
    WHERE u.user_id IS NULL AND s.status = 'ACTIVE'
  `);

  const [countRes] = await pool.query(
    `SELECT COUNT(*) AS total 
     FROM useraccount u 
     JOIN staff s ON u.staff_id = s.staff_id 
     WHERE ${whereSql}`,
    params
  );
  const total = Number(countRes[0].total || 0);

  const query = `
    SELECT 
      u.user_id, u.user_code, u.staff_id, u.username, u.role, u.account_status,
      u.two_factor_enabled, u.failed_login_attempts, u.locked_until,
      TIMESTAMPDIFF(SECOND, NOW(), u.locked_until) AS lockout_remaining_seconds,
      u.last_login, u.created_at, u.updated_at,
      s.staff_number, s.full_name, s.NIC, s.designation, s.department,
      s.prison_id, p.prison_name, p.prison_code, s.email, s.phone,
      s.status AS employment_status
    FROM useraccount u
    JOIN staff s ON u.staff_id = s.staff_id
    LEFT JOIN prison p ON s.prison_id = p.prison_id
    WHERE ${whereSql}
    ORDER BY u.created_at DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await pool.query(query, [...params, pageSize, offset]);
  const sRow = summaryRows[0] || {};

  return {
    data: rows.map(r => ({
      ...r,
      two_factor_enabled: Boolean(r.two_factor_enabled),
      is_locked: Boolean(r.locked_until && Number(r.lockout_remaining_seconds || 0) > 0)
    })),
    summary: {
      totalAccounts: Number(sRow.totalAccounts || 0),
      activeAccounts: Number(sRow.activeAccounts || 0),
      suspendedAccounts: Number(sRow.suspendedAccounts || 0),
      lockedAccounts: Number(sRow.lockedAccounts || 0),
      disabledAccounts: Number(sRow.disabledAccounts || 0),
      pendingAccounts: Number(sRow.pendingAccounts || 0),
      eligibleStaffWithoutAccount: Number(eligibleCountRows[0]?.cnt || 0)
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
 * Retrieves account by ID (joined with staff and prison)
 */
async function getUserAccountById(userId) {
  const [rows] = await pool.query(
    `SELECT 
      u.user_id, u.user_code, u.staff_id, u.username, u.role, u.account_status,
      u.two_factor_enabled, u.failed_login_attempts, u.locked_until,
      u.last_login, u.created_at, u.updated_at,
      s.staff_number, s.full_name, s.NIC, s.designation, s.department,
      s.prison_id, p.prison_name, p.prison_code, s.email, s.phone,
      s.status AS employment_status
    FROM useraccount u
    JOIN staff s ON u.staff_id = s.staff_id
    LEFT JOIN prison p ON s.prison_id = p.prison_id
    WHERE u.user_id = ?`,
    [userId]
  );

  if (rows.length === 0) return null;
  return {
    ...rows[0],
    two_factor_enabled: Boolean(rows[0].two_factor_enabled)
  };
}

/**
 * Updates permitted user account details (username and/or system role) while preserving linked staff_id
 */
async function updateUserAccount(userId, { username, role }, adminUser, ipAddress, userAgent) {
  const currentAccount = await getUserAccountById(userId);
  if (!currentAccount) {
    const error = new Error('User account not found');
    error.statusCode = 404;
    throw error;
  }

  const nextUsername = username !== undefined ? username.trim() : currentAccount.username;
  const nextRole = role !== undefined ? role : currentAccount.role;

  if (!ALL_ROLES.includes(nextRole)) {
    const error = new Error('Invalid role specified');
    error.statusCode = 400;
    throw error;
  }

  if (adminUser && String(adminUser.userId) === String(userId) && nextRole !== 'SYSTEM_ADMIN') {
    const error = new Error('You cannot demote your own active administrator account');
    error.statusCode = 400;
    throw error;
  }

  if (nextUsername !== currentAccount.username) {
    const [dupUser] = await pool.query(
      'SELECT user_id FROM useraccount WHERE username = ? AND user_id <> ?',
      [nextUsername, userId]
    );
    if (dupUser.length > 0) {
      const error = new Error('Username already exists. Please choose another username.');
      error.statusCode = 409;
      throw error;
    }
  }

  await pool.execute(
    'UPDATE useraccount SET username = ?, role = ?, updated_at = NOW() WHERE user_id = ?',
    [nextUsername, nextRole, userId]
  );

  const roleChanged = nextRole !== currentAccount.role;
  if (roleChanged) {
    // Invalidate existing sessions so stale permissions cannot remain active
    await revokeSessionsForUser(userId);
    await logAuditEvent({
      userId: adminUser?.userId || null,
      actionType: 'USER_ROLE_CHANGED',
      ipAddress,
      userAgent,
      details: { targetUserId: userId, previousRole: currentAccount.role, newRole: nextRole }
    });
  }

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'USER_ACCOUNT_UPDATED',
    ipAddress,
    userAgent,
    details: {
      targetUserId: userId,
      previousUsername: currentAccount.username,
      newUsername: nextUsername,
      roleChanged
    }
  });

  return await getUserAccountById(userId);
}

/**
 * Updates role of a user account and invalidates active sessions
 */
async function updateUserRole(userId, newRole, adminUser, ipAddress, userAgent) {
  if (!ALL_ROLES.includes(newRole)) {
    const error = new Error('Invalid role specified');
    error.statusCode = 400;
    throw error;
  }

  const currentAccount = await getUserAccountById(userId);
  if (!currentAccount) {
    const error = new Error('User account not found');
    error.statusCode = 404;
    throw error;
  }

  // Prevent admin from removing their own admin privileges by accident
  if (adminUser && String(adminUser.userId) === String(userId) && newRole !== 'SYSTEM_ADMIN') {
    const error = new Error('You cannot demote your own active administrator account');
    error.statusCode = 400;
    throw error;
  }

  await pool.execute('UPDATE useraccount SET role = ?, updated_at = NOW() WHERE user_id = ?', [newRole, userId]);
  await revokeSessionsForUser(userId);

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'USER_ROLE_CHANGED',
    ipAddress,
    userAgent,
    details: { targetUserId: userId, previousRole: currentAccount.role, newRole }
  });

  return await getUserAccountById(userId);
}

/**
 * Updates status of a user account (SUSPENDED, DISABLED, ACTIVE, or unlock)
 */
async function updateUserStatus(userId, { account_status, unlock = false, reason = null }, adminUser, ipAddress, userAgent) {
  if (unlock && !account_status) {
    return unlockUserAccount(userId, reason, adminUser, ipAddress, userAgent);
  }

  // Fetch current user account state to validate transition
  const currentUser = await getUserAccountById(userId);
  if (!currentUser) {
    const error = new Error('User account not found');
    error.statusCode = 404;
    throw error;
  }

  // Prevent admin from disabling or suspending their own account
  if (adminUser && String(adminUser.userId) === String(userId) && ['DISABLED', 'SUSPENDED'].includes(account_status)) {
    const error = new Error('You cannot disable or suspend your own active administrator account');
    error.statusCode = 400;
    throw error;
  }

  // Prevent activating an account whose staff record is inactive/suspended or incomplete onboarding
  if (account_status === 'ACTIVE') {
    if (currentUser.employment_status !== 'ACTIVE') {
      const error = new Error('Cannot activate an account belonging to an inactive or suspended staff member.');
      error.statusCode = 400;
      throw error;
    }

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

  // If suspending or disabling account, immediately revoke all active sessions for this user
  if (account_status === 'DISABLED' || account_status === 'SUSPENDED') {
    await revokeSessionsForUser(userId);
  }

  const auditAction =
    account_status === 'SUSPENDED'
      ? 'ACCOUNT_SUSPENDED'
      : account_status === 'DISABLED'
        ? 'ACCOUNT_DEACTIVATED'
        : account_status === 'ACTIVE'
          ? 'ACCOUNT_ACTIVATED'
          : 'ACCOUNT_UNLOCKED';

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: auditAction,
    ipAddress,
    userAgent,
    details: { targetUserId: userId, username: currentUser.username, previousStatus: currentUser.account_status, account_status, unlocked: unlock, reason: reason || null }
  });

  return await getUserAccountById(userId);
}

/**
 * Unlocks an account locked due to failed login attempts (SYSTEM_ADMIN only)
 * Preserves existing account_status, role, password_hash, 2FA secrets, and staff relationship.
 * Never reactivates intentionally SUSPENDED or DISABLED accounts.
 */
async function unlockUserAccount(userId, reason = null, adminUser, ipAddress, userAgent) {
  if (!adminUser || adminUser.role !== 'SYSTEM_ADMIN') {
    const error = new Error('Only System Administrators are authorized to unlock user accounts.');
    error.statusCode = 403;
    throw error;
  }

  const connection = await pool.getConnection();
  let previousFailedAttempts = 0;
  let previousLockedUntil = null;
  let username = '';
  let preservedStatus = '';

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT user_id, username, account_status, failed_login_attempts, locked_until FROM useraccount WHERE user_id = ? FOR UPDATE',
      [userId]
    );
    if (rows.length === 0) {
      const error = new Error('User account not found');
      error.statusCode = 404;
      throw error;
    }

    const current = rows[0];
    if (['DISABLED', 'SUSPENDED'].includes(current.account_status)) {
      const error = new Error(
        `Account '${current.username}' is ${current.account_status}. Administrative suspension/deactivation must be restored explicitly using Activate Account.`
      );
      error.statusCode = 400;
      throw error;
    }

    previousFailedAttempts = Number(current.failed_login_attempts || 0);
    previousLockedUntil = current.locked_until;
    username = current.username;
    preservedStatus = current.account_status;

    await connection.execute(
      `UPDATE useraccount
       SET failed_login_attempts = 0, locked_until = NULL, updated_at = NOW()
       WHERE user_id = ?`,
      [userId]
    );

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  await logAuditEvent({
    userId: adminUser.userId,
    actionType: 'ACCOUNT_UNLOCKED',
    ipAddress,
    userAgent,
    details: {
      targetUserId: userId,
      username,
      action: 'UNLOCK_ACCOUNT',
      previousFailedAttempts,
      previousLockedUntil,
      preservedAccountStatus: preservedStatus,
      reason: reason || 'Administrative unlock following failed login attempt lockout'
    }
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

/**
 * Admin-initiated password reset via existing secure token/email recovery workflow
 */
async function initiatePasswordResetByAdmin(userId, adminUser, ipAddress, userAgent) {
  const account = await getUserAccountById(userId);
  if (!account) {
    const error = new Error('User account not found');
    error.statusCode = 404;
    throw error;
  }

  if (account.account_status === 'DISABLED' || account.account_status === 'SUSPENDED' || account.employment_status !== 'ACTIVE') {
    const error = new Error('Password reset cannot be initiated for an inactive, suspended, or disabled account.');
    error.statusCode = 400;
    throw error;
  }

  if (!account.email) {
    const error = new Error('No email address registered for this staff member.');
    error.statusCode = 400;
    throw error;
  }

  await recoveryService.initiatePasswordReset(account.username);

  await logAuditEvent({
    userId: adminUser?.userId || null,
    actionType: 'PASSWORD_RESET_INITIATED',
    ipAddress,
    userAgent,
    details: { targetUserId: userId, username: account.username }
  });

  return {
    success: true,
    message: `Password reset link initiated and queued for ${account.email}.`
  };
}

module.exports = {
  createAccountForExistingStaff,
  listEligibleStaff,
  listUserAccounts,
  getUserAccountById,
  updateUserAccount,
  updateUserRole,
  updateUserStatus,
  unlockUserAccount,
  resendActivationInvitation,
  initiateMfaRecoveryByAdmin,
  initiatePasswordResetByAdmin
};
