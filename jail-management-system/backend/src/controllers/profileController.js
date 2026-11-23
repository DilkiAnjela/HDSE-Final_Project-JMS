
const pool = require('../config/database');
const { logAuditEvent } = require('../services/auditService');

/**
 * GET /api/profile
 */
async function getProfile(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;

    const [rows] = await pool.query(
      `SELECT 
        s.staff_id, s.staff_number, s.full_name, s.NIC, s.date_of_birth, s.gender,
        s.designation, s.department, s.phone, s.email, s.date_joined, s.status AS employment_status,
        u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled, u.last_login
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       WHERE u.user_id = ?`,
      [authUser.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }

    return res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/profile
 * Allows staff member to update only permitted personal contact information (phone, email)
 */
async function updateProfile(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { phone, email } = req.body;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    // Retrieve staff_id
    const [userRows] = await pool.execute('SELECT staff_id FROM useraccount WHERE user_id = ?', [authUser.userId]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, error: 'User record not found' });
    }
    const staffId = userRows[0].staff_id;

    const updates = [];
    const params = [];

    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(phone ? String(phone).trim() : null);
    }

    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email ? String(email).trim() : null);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No updateable fields provided' });
    }

    params.push(staffId);
    await pool.execute(`UPDATE staff SET ${updates.join(', ')} WHERE staff_id = ?`, params);

    await logAuditEvent({
      userId: authUser.userId,
      actionType: 'STAFF_PROFILE_UPDATED',
      ipAddress,
      userAgent,
      details: { staffId, fields: { phone, email } }
    });

    // Return updated record
    const [updatedRows] = await pool.query(
      `SELECT 
        s.staff_id, s.staff_number, s.full_name, s.NIC, s.date_of_birth, s.gender,
        s.designation, s.department, s.phone, s.email, s.date_joined, s.status AS employment_status,
        u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled, u.last_login
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       WHERE u.user_id = ?`,
      [authUser.userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Profile contact details updated successfully.',
      data: updatedRows[0]
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile
};
