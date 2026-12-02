const authService = require('../services/authService');
const recoveryService = require('../services/recoveryService');
const { verifyPassword, hashPassword } = require('../services/passwordService');
const { logAuditEvent } = require('../services/auditService');
const pool = require('../config/database');

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { username, password, portalType, designation } = req.body;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await authService.authenticateUser({
      username,
      password,
      portalType,
      designation,
      ipAddress,
      userAgent,
      session: req.session
    });

    if (result.require2FA) {
      return res.status(200).json({
        success: true,
        message: 'Password verified. Two-factor authentication required.',
        require2FA: true,
        pendingMfaSetup: result.pendingMfaSetup,
        user: result.user
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Authentication successful',
      require2FA: false,
      dashboardRoute: result.dashboardRoute,
      user: result.user
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/mfa/verify
 */
async function verifyMfa(req, res, next) {
  try {
    const { code, isRecoveryCode } = req.body;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await authService.verifyMfaChallenge({
      code,
      isRecoveryCode,
      ipAddress,
      userAgent,
      session: req.session,
      req
    });

    return res.status(200).json({
      success: true,
      message: 'Authentication successful',
      dashboardRoute: result.dashboardRoute,
      user: result.user
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/activate
 */
async function activateAccount(req, res, next) {
  try {
    const { token, password } = req.body;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await authService.completeActivationAndPassword({
      token,
      newPassword: password,
      ipAddress,
      userAgent,
      session: req.session
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      nextStep: result.nextStep
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/mfa/setup
 */
async function setupMfa(req, res, next) {
  try {
    const result = await authService.initiateTotpSetup({ session: req.session });

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/mfa/verify-setup
 */
async function verifyMfaSetup(req, res, next) {
  try {
    const { code } = req.body;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await authService.verifyAndFinalizeTotpSetup({
      code,
      ipAddress,
      userAgent,
      session: req.session
    });

    // Build user summary: prefer service-returned user (activation path), fallback to session (authenticated path)
    const userSummary = result.user || (req.session?.authenticatedUser
      ? {
          userId: req.session.authenticatedUser.userId,
          staffId: req.session.authenticatedUser.staffId,
          username: req.session.authenticatedUser.username,
          role: req.session.authenticatedUser.role,
          accountStatus: req.session.authenticatedUser.accountStatus || 'ACTIVE',
          fullName: req.session.authenticatedUser.fullName,
          dashboardRoute: authService.getRoleDashboardRoute(req.session.authenticatedUser.role)
        }
      : null);

    return res.status(200).json({
      success: true,
      message: result.message,
      recoveryCodes: result.recoveryCodes,
      user: userSummary,
      dashboardRoute: userSummary ? authService.getRoleDashboardRoute(userSummary.role) : '/login'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    const [rows] = await pool.query(
      `SELECT u.user_id, u.staff_id, u.username, u.role, u.account_status,
              u.two_factor_enabled, u.last_login, u.created_at,
              s.staff_number, s.full_name, s.NIC, s.gender, s.date_of_birth,
              s.designation, s.department, s.prison_id, p.prison_name, s.phone, s.email, s.date_joined, s.status AS employment_status
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       LEFT JOIN prison p ON s.prison_id = p.prison_id
       WHERE u.user_id = ?`,
      [authUser.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User record not found' });
    }

    const user = rows[0];

    if (user.employment_status !== 'ACTIVE' || !['ACTIVE', 'PENDING_MFA_SETUP'].includes(user.account_status)) {
      return req.session.destroy(() => {
        res.clearCookie(process.env.SESSION_COOKIE_NAME || 'jail_session');
        return res.status(401).json({ success: false, error: 'Session revoked because account or staff record is inactive.' });
      });
    }

    // Keep session attributes synced with latest DB role
    req.session.authenticatedUser.role = user.role;

    return res.status(200).json({
      success: true,
      data: {
        userId: user.user_id,
        staffId: user.staff_id,
        username: user.username,
        role: user.role,
        accountStatus: user.account_status,
        twoFactorEnabled: Boolean(user.two_factor_enabled),
        lastLogin: user.last_login,
        staffNumber: user.staff_number,
        fullName: user.full_name,
        nic: user.NIC,
        designation: user.designation,
        department: user.department,
        prisonId: user.prison_id,
        prisonName: user.prison_name,
        email: user.email,
        phone: user.phone,
        dateJoined: user.date_joined,
        employmentStatus: user.employment_status,
        dashboardRoute: authService.getRoleDashboardRoute(user.role)
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res) {
  const userId = req.session?.authenticatedUser?.userId;
  const ipAddress = req.ip || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];

  if (userId) {
    await logAuditEvent({
      userId,
      actionType: 'LOGOUT',
      ipAddress,
      userAgent
    });
  }

  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error destroying session:', err);
    }
    res.clearCookie(process.env.SESSION_COOKIE_NAME || 'jail_session');
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  });
}

/**
 * POST /api/auth/forgot-password
 */
async function forgotPassword(req, res, next) {
  try {
    const { identifier } = req.body;
    const result = await recoveryService.initiatePasswordReset(identifier);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/validate-reset-token
 */
async function validateResetToken(req, res, next) {
  try {
    const { token } = req.body;
    const result = await recoveryService.validatePasswordResetToken(token);

    if (!result.isValid) {
      return res.status(400).json({
        success: false,
        valid: false,
        error: result.error
      });
    }

    return res.status(200).json({
      success: true,
      valid: true,
      username: result.username,
      fullName: result.fullName
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/reset-password
 */
async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const result = await recoveryService.executePasswordReset(token, password);

    await logAuditEvent({
      userId: result.userId,
      actionType: 'PASSWORD_RESET_COMPLETED',
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
      details: { username: result.username }
    });

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You may now sign in with your new password.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/change-password
 */
async function changePassword(req, res, next) {
  try {
    const userId = req.session.authenticatedUser.userId;
    const { currentPassword, newPassword } = req.body;

    const [rows] = await pool.execute('SELECT password_hash FROM useraccount WHERE user_id = ?', [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const currentHash = rows[0].password_hash;
    const isCurrentValid = await verifyPassword(currentHash, currentPassword);

    if (!isCurrentValid) {
      return res.status(400).json({ success: false, error: 'Current password is incorrect' });
    }

    const newHash = await hashPassword(newPassword);

    await pool.execute(
      'UPDATE useraccount SET password_hash = ?, updated_at = NOW() WHERE user_id = ?',
      [newHash, userId]
    );

    await logAuditEvent({
      userId,
      actionType: 'PASSWORD_CHANGED',
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/designations
 */
async function getStaffDesignations(req, res, next) {
  try {
    const designations = await authService.getStaffDesignations();
    return res.status(200).json({
      success: true,
      data: designations
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  login,
  getStaffDesignations,
  verifyMfa,
  activateAccount,
  setupMfa,
  verifyMfaSetup,
  getMe,
  logout,
  forgotPassword,
  validateResetToken,
  resetPassword,
  changePassword
};