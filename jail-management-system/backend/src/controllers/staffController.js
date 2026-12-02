const staffService = require('../services/staffService');

/**
 * POST /api/staff
 */
async function createStaff(req, res, next) {
  try {
    const {
      staff_number, full_name, NIC, date_of_birth, gender,
      designation, department, prison_id, phone, email, date_joined, status,
      createAccount, username, role
    } = req.body;

    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const staffData = {
      staff_number,
      full_name,
      NIC,
      date_of_birth,
      gender,
      designation,
      department,
      prison_id: prison_id !== undefined && prison_id !== null && String(prison_id).trim() !== ''
        ? String(prison_id).trim()
        : null,
      phone,
      email,
      date_joined,
      status
    };

    const shouldCreateAccount = Boolean(createAccount || req.body.create_account);
    const accountData = shouldCreateAccount ? { createAccount: true, username: (username || req.body.username || '').trim(), role: role || req.body.role } : null;

    const result = await staffService.createStaffWithOptionalAccount({
      staffData,
      accountData,
      adminUser,
      ipAddress,
      userAgent
    });

    return res.status(201).json({
      success: true,
      message: createAccount
        ? (result.activationInvitation?.emailDelivered
            ? 'Staff member created and activation email dispatched successfully.'
            : 'Staff member and login account created. (Activation invitation logged in outbox).')
        : 'Staff member record created successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/staff
 */
async function getStaffList(req, res, next) {
  try {
    const { search, prison_id, department, designation, status, accountAvailability, accountStatus, page, limit } = req.query;

    const result = await staffService.listStaff({
      search,
      prison_id,
      department,
      designation,
      status,
      accountAvailability: accountStatus || accountAvailability,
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
 * GET /api/staff/:id
 */
async function getStaffById(req, res, next) {
  try {
    const { id } = req.params;
    const staff = await staffService.getStaffById(id);

    if (!staff) {
      return res.status(404).json({ success: false, error: 'Staff member not found' });
    }

    return res.status(200).json({
      success: true,
      data: staff
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/staff/:id
 */
async function updateStaff(req, res, next) {
  try {
    const { id } = req.params;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const updated = await staffService.updateStaff(id, req.body, adminUser, ipAddress, userAgent);

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Staff member not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Staff member record updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/staff/:id/deactivate
 */
async function deactivateStaff(req, res, next) {
  try {
    const { id } = req.params;
    const adminUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const updated = await staffService.deactivateStaff(id, adminUser, ipAddress, userAgent);

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Staff member not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Staff member deactivated safely and associated login access revoked.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createStaff,
  getStaffList,
  getStaffById,
  updateStaff,
  deactivateStaff
};
