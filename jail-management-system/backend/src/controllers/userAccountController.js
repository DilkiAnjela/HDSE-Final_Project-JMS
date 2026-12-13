const userAccountService = require('../services/userAccountService');

/**
 * POST /api/useraccounts
 */
async function createAccount(req, res, next) {
  try {
    const { staffId, username, role } = req.body;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await userAccountService.createAccountForExistingStaff({
      staffId: String(staffId).trim(),
      username,
      role,
      adminUser,
      ipAddress,
      userAgent
    });

    return res.status(201).json({
      success: true,
      message: result.activationInvitation?.emailDelivered
        ? 'Login account created and activation invitation sent.'
        : 'Login account created successfully. (Activation invitation queued in outbox).',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/useraccounts/eligible-staff
 */
async function listEligibleStaff(req, res, next) {
  try {
    const { search, prison_id } = req.query;
    const data = await userAccountService.listEligibleStaff({ search, prison_id });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/useraccounts
 */
async function listAccounts(req, res, next) {
  try {
    const { search, role, status, prison_id, page, limit } = req.query;

    const result = await userAccountService.listUserAccounts({
      search,
      role,
      status,
      prison_id,
      page,
      limit
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      summary: result.summary,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/useraccounts/:id
 */
async function getAccountById(req, res, next) {
  try {
    const { id } = req.params;
    const account = await userAccountService.getUserAccountById(id);

    if (!account) {
      return res.status(404).json({ success: false, error: 'User account not found' });
    }

    return res.status(200).json({
      success: true,
      data: account
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/useraccounts/:id/role
 */
async function updateRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const updated = await userAccountService.updateUserRole(id, role, adminUser, ipAddress, userAgent);

    return res.status(200).json({
      success: true,
      message: 'User account role updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/useraccounts/:id/status
 */
async function updateStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { account_status, unlock, reason } = req.body;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const updated = await userAccountService.updateUserStatus(
      id,
      { account_status, unlock, reason },
      adminUser,
      ipAddress,
      userAgent
    );

    return res.status(200).json({
      success: true,
      message: unlock ? 'User account unlocked successfully.' : 'User account status updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/useraccounts/:id/unlock
 */
async function unlockAccount(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const updated = await userAccountService.unlockUserAccount(id, reason, adminUser, ipAddress, userAgent);

    return res.status(200).json({
      success: true,
      message: 'User account unlocked successfully. Failed login counter reset and lockout cleared.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/useraccounts/:id/resend-activation
 */
async function resendActivation(req, res, next) {
  try {
    const { id } = req.params;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await userAccountService.resendActivationInvitation(id, adminUser, ipAddress, userAgent);

    return res.status(200).json({
      success: true,
      message: result.emailDelivered
        ? 'Activation invitation email resent successfully.'
        : 'Activation token regenerated and recorded in outbox.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/useraccounts/:id/reset-mfa
 */
async function resetMfa(req, res, next) {
  try {
    const { id } = req.params;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await userAccountService.initiateMfaRecoveryByAdmin(id, adminUser, ipAddress, userAgent);

    return res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT / PATCH /api/useraccounts/:id
 */
async function updateAccount(req, res, next) {
  try {
    const { id } = req.params;
    const { username, role } = req.body;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const updated = await userAccountService.updateUserAccount(
      id,
      { username, role },
      adminUser,
      ipAddress,
      userAgent
    );

    return res.status(200).json({
      success: true,
      message: 'User account updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/useraccounts/:id/initiate-password-reset
 */
async function initiatePasswordReset(req, res, next) {
  try {
    const { id } = req.params;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await userAccountService.initiatePasswordResetByAdmin(id, adminUser, ipAddress, userAgent);

    return res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createAccount,
  listEligibleStaff,
  listAccounts,
  getAccountById,
  updateAccount,
  updateRole,
  updateStatus,
  unlockAccount,
  resendActivation,
  resetMfa,
  initiatePasswordReset
};
