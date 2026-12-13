const pool = require('../config/database');
const { verifyPassword, hashPassword, validatePasswordStrength } = require('./passwordService');
const { generateTotpSetup, verifyTotpToken, createMfaRecoveryCodes, verifyAndConsumeRecoveryCode } = require('./twoFactorService');
const { hashToken, generateRandomToken } = require('../utils/cryptoUtils');
const { logAuditEvent } = require('./auditService');
const { MAX_LOGIN_ATTEMPTS, LOCKOUT_DURATION_MINUTES } = require('../config/security');

const VALID_LOGIN_ACCOUNT_STATES = Object.freeze(['ACTIVE', 'PENDING_MFA_SETUP']);
const MFA_CHALLENGE_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes
const MAX_MFA_CHALLENGE_ATTEMPTS = 5;

/**
 * Maps user roles to their respective frontend dashboard routes
 */
function getRoleDashboardRoute(role) {
  switch (role) {
    case 'SYSTEM_ADMIN':
      return '/admin/dashboard';
    case 'PRISON_OFFICER':
      return '/officer/dashboard';
    case 'REHABILITATION_OFFICER':
      return '/rehabilitation/dashboard';
    case 'MEDICAL_OFFICER':
      return '/medical/dashboard';
    case 'LEGAL_OFFICER':
      return '/legal/dashboard';
    default:
      return '/dashboard';
  }
}

/**
 * Step 1: Initial Login with Username and Password (Supports Dual Portal: ADMIN / STAFF)
 */
async function authenticateUser({ username, password, portalType, designation, ipAddress, userAgent, session }) {
  if (!username || !password) {
    const error = new Error('Username and password are required.');
    error.statusCode = 400;
    throw error;
  }

  const trimmedIdentifier = username.trim();

  const [users] = await pool.query(
    `SELECT u.user_id, u.staff_id, u.username, u.password_hash, u.role,
            u.two_factor_enabled, u.two_factor_secret_encrypted,
            u.failed_login_attempts, u.locked_until,
            TIMESTAMPDIFF(SECOND, NOW(), u.locked_until) AS lockout_remaining_seconds,
            u.account_status,
            s.full_name, s.staff_number, s.status AS employment_status, s.email, s.designation
     FROM useraccount u
     JOIN staff s ON u.staff_id = s.staff_id
     WHERE u.username = ? OR s.email = ?`,
    [trimmedIdentifier, trimmedIdentifier]
  );

  if (users.length === 0) {
    // Avoid user enumeration
    await logAuditEvent({
      actionType: 'LOGIN_FAILED_UNKNOWN_USER',
      ipAddress,
      userAgent,
      details: { username: username.trim() }
    });
    const error = new Error('Invalid username or password.');
    error.statusCode = 401;
    throw error;
  }

  const user = users[0];

  // 1. Check account lockout against authoritative MySQL server time
  if (user.locked_until) {
    const remainingSeconds = Number(user.lockout_remaining_seconds || 0);
    if (remainingSeconds > 0) {
      const remainingMinutes = Math.max(1, Math.ceil(remainingSeconds / 60));
      const error = new Error(`Account is temporarily locked due to multiple failed login attempts. Try again in ${remainingMinutes} minute(s).`);
      error.statusCode = 423;
      throw error;
    }

    // Lockout window has expired — reset counter and clear expired lock before password check
    await pool.execute(
      'UPDATE useraccount SET failed_login_attempts = 0, locked_until = NULL, updated_at = NOW() WHERE user_id = ?',
      [user.user_id]
    );
    await logAuditEvent({
      userId: user.user_id,
      actionType: 'ACCOUNT_LOCKOUT_EXPIRED',
      ipAddress,
      userAgent,
      details: { username: user.username, previousFailedAttempts: user.failed_login_attempts, previousLockedUntil: user.locked_until }
    });
    user.failed_login_attempts = 0;
    user.locked_until = null;
  }

  // 2. Check staff employment status
  if (user.employment_status !== 'ACTIVE') {
    const error = new Error('Access denied. Staff member record is currently inactive.');
    error.statusCode = 403;
    throw error;
  }

  // 3. Check account status allowlist
  if (user.account_status === 'DISABLED') {
    const error = new Error('This account has been disabled. Please contact your system administrator.');
    error.statusCode = 403;
    throw error;
  }

  if (user.account_status === 'SUSPENDED') {
    const error = new Error('This account has been temporarily suspended. Please contact your system administrator.');
    error.statusCode = 403;
    throw error;
  }

  if (user.account_status === 'PENDING_ACTIVATION') {
    const error = new Error('Account pending activation. Please check your activation email.');
    error.statusCode = 403;
    throw error;
  }

  if (!VALID_LOGIN_ACCOUNT_STATES.includes(user.account_status)) {
    const error = new Error('Access denied. Invalid account status.');
    error.statusCode = 403;
    throw error;
  }

  // 4. Check if password has been created yet (reject null or empty hashes safely)
  if (!user.password_hash || typeof user.password_hash !== 'string' || user.password_hash.trim().length === 0) {
    const error = new Error('Account setup is incomplete. Please complete activation link sent to your email.');
    error.statusCode = 403;
    throw error;
  }

  // 5. Verify Argon2id Password Hash
  const isPasswordValid = await verifyPassword(user.password_hash, password);

  if (!isPasswordValid) {
    const newFailedAttempts = Number(user.failed_login_attempts || 0) + 1;
    const shouldLock = newFailedAttempts >= MAX_LOGIN_ATTEMPTS;

    if (shouldLock) {
      await pool.execute(
        'UPDATE useraccount SET failed_login_attempts = ?, locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE), updated_at = NOW() WHERE user_id = ?',
        [newFailedAttempts, LOCKOUT_DURATION_MINUTES, user.user_id]
      );
    } else {
      await pool.execute(
        'UPDATE useraccount SET failed_login_attempts = ?, locked_until = NULL, updated_at = NOW() WHERE user_id = ?',
        [newFailedAttempts, user.user_id]
      );
    }

    await logAuditEvent({
      userId: user.user_id,
      actionType: 'LOGIN_FAILED_BAD_PASSWORD',
      ipAddress,
      userAgent,
      details: { attempts: newFailedAttempts, locked: shouldLock }
    });

    if (shouldLock) {
      await logAuditEvent({
        userId: user.user_id,
        actionType: 'ACCOUNT_LOCKED',
        ipAddress,
        userAgent,
        details: { username: user.username, failedAttempts: newFailedAttempts, lockoutMinutes: LOCKOUT_DURATION_MINUTES }
      });
    }

    const error = new Error(shouldLock
      ? `Too many failed attempts. Account locked for ${LOCKOUT_DURATION_MINUTES} minutes.`
      : 'Invalid username or password.'
    );
    error.statusCode = 401;
    throw error;
  }

  // Reset failed login counter on successful password check
  await pool.execute(
    'UPDATE useraccount SET failed_login_attempts = 0, locked_until = NULL WHERE user_id = ?',
    [user.user_id]
  );

  // Validate Portal Type Authorization (Administrator vs Staff)
  if (portalType === 'ADMIN') {
    if (user.role !== 'SYSTEM_ADMIN') {
      await logAuditEvent({
        userId: user.user_id,
        actionType: 'UNAUTHORIZED_ADMIN_PORTAL_ATTEMPT',
        ipAddress,
        userAgent,
        details: { attemptedRole: user.role, portalType: 'ADMIN' }
      });
      const error = new Error('Access denied. This portal is restricted to authorized System Administrators.');
      error.statusCode = 403;
      throw error;
    }
  } else if (portalType === 'STAFF') {
    if (user.role === 'SYSTEM_ADMIN') {
      await logAuditEvent({
        userId: user.user_id,
        actionType: 'ADMIN_IN_STAFF_PORTAL_ATTEMPT',
        ipAddress,
        userAgent,
        details: { attemptedRole: user.role, portalType: 'STAFF' }
      });
      const error = new Error('System Administrators must use the System Administrator Login portal.');
      error.statusCode = 403;
      throw error;
    }

    if (designation && designation.trim()) {
      const normalizedDesignation = designation.trim().toUpperCase();
      if (user.role !== normalizedDesignation) {
        await logAuditEvent({
          userId: user.user_id,
          actionType: 'STAFF_DESIGNATION_MISMATCH',
          ipAddress,
          userAgent,
          details: { actualRole: user.role, selectedDesignation: normalizedDesignation }
        });
        const error = new Error('Access denied. Selected designation does not match your assigned staff profile.');
        error.statusCode = 403;
        throw error;
      }
    }
  }

  // Case A: Initial onboarding requires MFA setup
  if (user.account_status === 'PENDING_MFA_SETUP') {
    session.mfaChallenge = {
      userId: user.user_id,
      staffId: user.staff_id,
      username: user.username,
      role: user.role,
      fullName: user.full_name,
      staffNumber: user.staff_number,
      pendingMfaSetup: true,
      attempts: 0,
      createdAt: Date.now()
    };

    await logAuditEvent({
      userId: user.user_id,
      actionType: 'FIRST_FACTOR_PASSED',
      ipAddress,
      userAgent,
      details: { pendingMfaSetup: true }
    });

    return {
      require2FA: true,
      pendingMfaSetup: true,
      user: {
        username: user.username,
        role: user.role,
        fullName: user.full_name
      }
    };
  }

  // Case B: Two-Factor Authentication is enabled -> require 6-digit verification code
  if (user.two_factor_enabled && user.two_factor_secret_encrypted) {
    session.mfaChallenge = {
      userId: user.user_id,
      staffId: user.staff_id,
      username: user.username,
      role: user.role,
      fullName: user.full_name,
      staffNumber: user.staff_number,
      pendingMfaSetup: false,
      attempts: 0,
      createdAt: Date.now()
    };

    await logAuditEvent({
      userId: user.user_id,
      actionType: 'FIRST_FACTOR_PASSED',
      ipAddress,
      userAgent,
      details: { pendingMfaSetup: false }
    });

    return {
      require2FA: true,
      pendingMfaSetup: false,
      user: {
        username: user.username,
        role: user.role,
        fullName: user.full_name
      }
    };
  }

  // Case C: Two-Factor Authentication is disabled initially -> direct authentication
  session.authenticatedUser = {
    userId: user.user_id,
    staffId: user.staff_id,
    username: user.username,
    role: user.role,
    fullName: user.full_name,
    staffNumber: user.staff_number,
    loginAt: new Date().toISOString()
  };

  await pool.execute('UPDATE useraccount SET last_login = NOW() WHERE user_id = ?', [user.user_id]);

  await logAuditEvent({
    userId: user.user_id,
    actionType: 'LOGIN_SUCCESS',
    ipAddress,
    userAgent,
    details: {
      method: 'PASSWORD_ONLY',
      role: user.role,
      username: user.username
    }
  });

  const dashboardRoute = getRoleDashboardRoute(user.role);

  return {
    require2FA: false,
    pendingMfaSetup: false,
    dashboardRoute,
    user: session.authenticatedUser
  };
}

/**
 * Step 2: Verify Google Authenticator 6-digit TOTP or Recovery Code
 */
async function verifyMfaChallenge({ code, isRecoveryCode = false, ipAddress, userAgent, session, req }) {
  if (!session || !session.mfaChallenge) {
    const error = new Error('No active MFA challenge found. Please sign in again.');
    error.statusCode = 401;
    throw error;
  }

  // 1. Check MFA challenge expiration (5 minutes)
  const challengeAge = Date.now() - session.mfaChallenge.createdAt;
  if (challengeAge > MFA_CHALLENGE_MAX_AGE_MS) {
    delete session.mfaChallenge;
    const error = new Error('MFA challenge has expired (5 minute limit). Please sign in again.');
    error.statusCode = 401;
    throw error;
  }

  // 2. Check MFA challenge attempt limiting
  session.mfaChallenge.attempts = (session.mfaChallenge.attempts || 0) + 1;
  if (session.mfaChallenge.attempts > MAX_MFA_CHALLENGE_ATTEMPTS) {
    delete session.mfaChallenge;
    const error = new Error('Too many failed MFA verification attempts. Challenge has been invalidated. Please sign in again.');
    error.statusCode = 401;
    throw error;
  }

  const { userId, pendingMfaSetup } = session.mfaChallenge;

  if (pendingMfaSetup) {
    const error = new Error('Google Authenticator setup is required before completing sign-in.');
    error.statusCode = 403;
    error.requiresSetup = true;
    throw error;
  }

  // 3. Re-check account status, employment status, lockout, and active role from live database
  const [dbUsers] = await pool.query(
    `SELECT u.user_id, u.staff_id, u.username, u.role, u.account_status,
            u.two_factor_enabled, u.two_factor_secret_encrypted,
            u.failed_login_attempts, u.locked_until,
            TIMESTAMPDIFF(SECOND, NOW(), u.locked_until) AS lockout_remaining_seconds,
            s.full_name, s.staff_number, s.prison_id, s.status AS employment_status
     FROM useraccount u
     JOIN staff s ON u.staff_id = s.staff_id
     WHERE u.user_id = ?`,
    [userId]
  );

  if (dbUsers.length === 0) {
    delete session.mfaChallenge;
    const error = new Error('User account not found. Please sign in again.');
    error.statusCode = 401;
    throw error;
  }

  const currentUser = dbUsers[0];

  // Re-verify employment status
  if (currentUser.employment_status !== 'ACTIVE') {
    delete session.mfaChallenge;
    const error = new Error('Access denied. Staff member record is currently inactive.');
    error.statusCode = 403;
    throw error;
  }

  // Re-verify account status
  if (currentUser.account_status !== 'ACTIVE') {
    delete session.mfaChallenge;
    const error = new Error('Access denied. Account has been disabled or is not active.');
    error.statusCode = 403;
    throw error;
  }

  // Re-verify lockout using authoritative DB clock
  if (currentUser.locked_until && Number(currentUser.lockout_remaining_seconds || 0) > 0) {
    delete session.mfaChallenge;
    const error = new Error('Account is temporarily locked.');
    error.statusCode = 423;
    throw error;
  }

  // Re-verify MFA enrollment
  if (!currentUser.two_factor_enabled || !currentUser.two_factor_secret_encrypted) {
    delete session.mfaChallenge;
    const error = new Error('MFA credentials not configured. Please contact administrator.');
    error.statusCode = 400;
    throw error;
  }

  // 4. Verify code (with replay protection for TOTP and atomic consumption for recovery codes)
  let verified = false;

  if (isRecoveryCode) {
    verified = await verifyAndConsumeRecoveryCode(userId, code);
  } else {
    verified = await verifyTotpToken(code, currentUser.two_factor_secret_encrypted, userId);
  }

  if (!verified) {
    await logAuditEvent({
      userId,
      actionType: isRecoveryCode ? 'MFA_RECOVERY_CODE_FAILED' : 'MFA_TOTP_FAILED',
      ipAddress,
      userAgent,
      details: { username: currentUser.username, attempts: session.mfaChallenge.attempts }
    });
    const error = new Error(isRecoveryCode ? 'Invalid or already consumed recovery code.' : 'Invalid 6-digit verification code.');
    error.statusCode = 401;
    throw error;
  }

  // Consume challenge
  delete session.mfaChallenge;

  // 5. Regenerate session ID to prevent session fixation attacks
  await new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  // Re-issue CSRF token in the fresh session
  req.session.csrfToken = generateRandomToken(32);

  // Populate fully authenticated session using fresh database attributes
  req.session.authenticatedUser = {
    userId: currentUser.user_id,
    staffId: currentUser.staff_id,
    username: currentUser.username,
    role: currentUser.role, // Live role from DB
    fullName: currentUser.full_name,
    staffNumber: currentUser.staff_number,
    prisonId: currentUser.prison_id || null,
    loginAt: new Date().toISOString()
  };

  // Update useraccount last_login
  await pool.execute('UPDATE useraccount SET last_login = NOW() WHERE user_id = ?', [userId]);

  await logAuditEvent({
    userId,
    actionType: 'LOGIN_SUCCESS',
    ipAddress,
    userAgent,
    details: {
      method: isRecoveryCode ? 'RECOVERY_CODE' : 'TOTP',
      role: currentUser.role,
      username: currentUser.username
    }
  });

  const dashboardRoute = getRoleDashboardRoute(currentUser.role);

  return {
    success: true,
    dashboardRoute,
    user: req.session.authenticatedUser,
    csrfToken: req.session.csrfToken
  };
}

/**
 * Step 3: Complete Account Activation and Create First Staff Password
 * Wrapped in a transaction with row-level locking to prevent race conditions
 */
async function completeActivationAndPassword({ token, newPassword, ipAddress, userAgent, session }) {
  if (!token || typeof token !== 'string') {
    const error = new Error('Activation token is required.');
    error.statusCode = 400;
    throw error;
  }

  const tokenHash = hashToken(token.trim());
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Lock token and join with useraccount and staff FOR UPDATE
    const [rows] = await connection.query(
      `SELECT t.token_id, t.user_id, t.expires_at, t.is_used,
              u.username, u.account_status, u.role,
              s.staff_id, s.full_name, s.email, s.staff_number, s.status AS staff_status
       FROM account_activation_tokens t
       JOIN useraccount u ON t.user_id = u.user_id
       JOIN staff s ON u.staff_id = s.staff_id
       WHERE t.token_hash = ?
       FOR UPDATE`,
      [tokenHash]
    );

    if (rows.length === 0) {
      await connection.rollback();
      const error = new Error('Invalid or unrecognized activation link.');
      error.statusCode = 400;
      throw error;
    }

    const record = rows[0];

    if (record.is_used) {
      await connection.rollback();
      const error = new Error('This activation link has already been used.');
      error.statusCode = 400;
      throw error;
    }

    if (new Date(record.expires_at) < new Date()) {
      await connection.rollback();
      const error = new Error('This activation link has expired (valid for 30 minutes).');
      error.statusCode = 400;
      throw error;
    }

    if (record.account_status !== 'PENDING_ACTIVATION') {
      await connection.rollback();
      const error = new Error('Account is not in a valid state for activation.');
      error.statusCode = 400;
      throw error;
    }

    if (record.staff_status !== 'ACTIVE') {
      await connection.rollback();
      const error = new Error('Access denied. Staff member record is not active.');
      error.statusCode = 403;
      throw error;
    }

    // 2. Validate password strength
    const strength = validatePasswordStrength(newPassword);
    if (!strength.isValid) {
      await connection.rollback();
      const error = new Error(strength.error);
      error.statusCode = 400;
      throw error;
    }

    const passwordHash = await hashPassword(newPassword);

    // 3. Atomically consume token
    const [tokenUpdate] = await connection.execute(
      'UPDATE account_activation_tokens SET is_used = 1 WHERE token_id = ? AND is_used = 0',
      [record.token_id]
    );

    if (tokenUpdate.affectedRows === 0) {
      await connection.rollback();
      const error = new Error('This activation link has already been used.');
      error.statusCode = 400;
      throw error;
    }

    // 4. Update useraccount to PENDING_MFA_SETUP
    await connection.execute(
      `UPDATE useraccount 
       SET password_hash = ?, account_status = 'PENDING_MFA_SETUP', updated_at = NOW() 
       WHERE user_id = ?`,
      [passwordHash, record.user_id]
    );

    await connection.commit();

    // 5. Create restricted MFA setup challenge in session
    session.mfaChallenge = {
      userId: record.user_id,
      staffId: record.staff_id,
      username: record.username,
      role: record.role,
      fullName: record.full_name,
      staffNumber: record.staff_number,
      pendingMfaSetup: true,
      attempts: 0,
      createdAt: Date.now()
    };

    await logAuditEvent({
      userId: record.user_id,
      actionType: 'ACCOUNT_ACTIVATED_PASSWORD_CREATED',
      ipAddress,
      userAgent,
      details: { username: record.username }
    });

    return {
      success: true,
      message: 'Password created successfully. Please configure Google Authenticator.',
      nextStep: '/setup-2fa',
      user: {
        username: record.username,
        role: record.role,
        fullName: record.full_name
      }
    };

  } catch (error) {
    if (connection) await connection.rollback();
    throw error;
  } finally {
    if (connection) connection.release();
  }
}

/**
 * Step 4: Initiate Google Authenticator Enrollment
 */
async function initiateTotpSetup({ session }) {
  const isChallenged = session?.mfaChallenge && session.mfaChallenge.pendingMfaSetup;
  const isAuthenticated = Boolean(session?.authenticatedUser);

  if (!isChallenged && !isAuthenticated) {
    const error = new Error('You do not have an active MFA setup session. Please sign in or use your activation link.');
    error.statusCode = 401;
    throw error;
  }

  // Check challenge age if in pre-auth challenge flow
  if (isChallenged && (Date.now() - session.mfaChallenge.createdAt > MFA_CHALLENGE_MAX_AGE_MS)) {
    delete session.mfaChallenge;
    const error = new Error('MFA setup session has expired. Please sign in or reactivate.');
    error.statusCode = 401;
    throw error;
  }

  const username = isChallenged ? session.mfaChallenge.username : session.authenticatedUser.username;
  const { secret, encryptedSecret, qrCodeUrl } = await generateTotpSetup(username);

  // Store encrypted pending secret in session until verified
  session.pendingTotpSecretEncrypted = encryptedSecret;

  return {
    secret, // Shown to user for manual entry option
    qrCodeUrl
  };
}

/**
 * Step 5: Verify and Finalize Google Authenticator Setup
 */
async function verifyAndFinalizeTotpSetup({ code, ipAddress, userAgent, session }) {
  const isChallenged = session?.mfaChallenge && session.mfaChallenge.pendingMfaSetup;
  const isAuthenticated = Boolean(session?.authenticatedUser);

  if ((!isChallenged && !isAuthenticated) || !session?.pendingTotpSecretEncrypted) {
    const error = new Error('MFA setup session has expired or is invalid. Please start again.');
    error.statusCode = 400;
    throw error;
  }

  // Check challenge age if in pre-auth challenge flow
  if (isChallenged && (Date.now() - session.mfaChallenge.createdAt > MFA_CHALLENGE_MAX_AGE_MS)) {
    delete session.pendingTotpSecretEncrypted;
    delete session.mfaChallenge;
    const error = new Error('MFA setup session has expired. Please start again.');
    error.statusCode = 400;
    throw error;
  }

  const userId = isChallenged ? session.mfaChallenge.userId : session.authenticatedUser.userId;
  const username = isChallenged ? session.mfaChallenge.username : session.authenticatedUser.username;
  const isValid = await verifyTotpToken(code, session.pendingTotpSecretEncrypted);

  if (!isValid) {
    await logAuditEvent({
      userId,
      actionType: 'MFA_SETUP_CODE_VERIFICATION_FAILED',
      ipAddress,
      userAgent,
      details: { username }
    });
    const error = new Error('Invalid verification code. Please check your Google Authenticator app and try again.');
    error.statusCode = 400;
    throw error;
  }

  // 1. Store encrypted secret in useraccount and set ACTIVE
  await pool.execute(
    `UPDATE useraccount 
     SET two_factor_secret_encrypted = ?, two_factor_enabled = 1, account_status = 'ACTIVE', updated_at = NOW() 
     WHERE user_id = ?`,
    [session.pendingTotpSecretEncrypted, userId]
  );

  // If user is already authenticated in session, update session flag
  if (session.authenticatedUser) {
    session.authenticatedUser.twoFactorEnabled = true;
  }

  // 2. Generate single-use recovery codes
  const recoveryCodes = await createMfaRecoveryCodes(userId);

  // 3. Query fresh user data for response (also used for activation email)
  let activatedUser = null;
  try {
    const [userRows] = await pool.query(
      `SELECT u.user_id, u.staff_id, u.username, u.role, u.account_status,
              u.two_factor_enabled, s.full_name, s.email, s.staff_number, s.prison_id
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       WHERE u.user_id = ?`,
      [userId]
    );
    if (userRows.length > 0) {
      activatedUser = userRows[0];
      if (activatedUser.email) {
        const { generateActivationConfirmationEmail } = require('../templates/activationConfirmationEmail');
        const { sendEmail } = require('./emailService');
        const emailContent = generateActivationConfirmationEmail({
          fullName: activatedUser.full_name,
          username: activatedUser.username,
          role: activatedUser.role
        });
        sendEmail({
          to: activatedUser.email,
          subject: emailContent.subject,
          html: emailContent.html,
          text: emailContent.text
        }).catch(e => console.warn('[AuthService] Activation confirmation dispatch notice:', e.message));
      }
    }
  } catch (emailErr) {
    console.warn('[AuthService] Activation confirmation queuing notice:', emailErr.message);
  }

  // 4. Clear pending setup session data
  delete session.pendingTotpSecretEncrypted;
  delete session.mfaChallenge;

  await logAuditEvent({
    userId,
    actionType: 'MFA_SETUP_COMPLETED',
    ipAddress,
    userAgent,
    details: { username }
  });

  return {
    success: true,
    message: 'Google Authenticator configured successfully. Save your recovery codes safely.',
    recoveryCodes,
    user: activatedUser
      ? {
          userId: activatedUser.user_id,
          staffId: activatedUser.staff_id,
          username: activatedUser.username,
          role: activatedUser.role,
          accountStatus: activatedUser.account_status,
          fullName: activatedUser.full_name,
          staffNumber: activatedUser.staff_number,
          prisonId: activatedUser.prison_id,
          dashboardRoute: getRoleDashboardRoute(activatedUser.role)
        }
      : null
  };
}

/**
 * Retrieves available staff designations from the system
 */
async function getStaffDesignations() {
  return [
    { value: 'PRISON_OFFICER', label: 'Prison Officer' },
    { value: 'MEDICAL_OFFICER', label: 'Medical Officer' },
    { value: 'LEGAL_OFFICER', label: 'Legal Officer' },
    { value: 'REHABILITATION_OFFICER', label: 'Rehabilitation Officer' }
  ];
}

module.exports = {
  authenticateUser,
  verifyMfaChallenge,
  completeActivationAndPassword,
  initiateTotpSetup,
  verifyAndFinalizeTotpSetup,
  getRoleDashboardRoute,
  getStaffDesignations
};
