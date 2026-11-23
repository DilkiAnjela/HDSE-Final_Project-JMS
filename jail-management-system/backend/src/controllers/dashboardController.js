const pool = require('../config/database');

/**
 * GET /api/dashboard/admin/summary
 * Retrieves institutional counts and statistics directly from MySQL tables
 */
async function getAdminSummary(req, res, next) {
  try {
    // 1. Staff Statistics
    const [staffCounts] = await pool.query(`
      SELECT 
        COUNT(*) AS totalStaff,
        SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeStaff,
        SUM(CASE WHEN status = 'INACTIVE' THEN 1 ELSE 0 END) AS inactiveStaff,
        SUM(CASE WHEN status = 'SUSPENDED' THEN 1 ELSE 0 END) AS suspendedStaff
      FROM staff
    `);

    // 2. User Account Statistics
    const [accountCounts] = await pool.query(`
      SELECT 
        COUNT(*) AS totalAccounts,
        SUM(CASE WHEN account_status = 'ACTIVE' THEN 1 ELSE 0 END) AS activeAccounts,
        SUM(CASE WHEN account_status = 'PENDING_ACTIVATION' THEN 1 ELSE 0 END) AS pendingActivation,
        SUM(CASE WHEN account_status = 'PENDING_MFA_SETUP' THEN 1 ELSE 0 END) AS pendingMfaSetup,
        SUM(CASE WHEN account_status = 'DISABLED' THEN 1 ELSE 0 END) AS disabledAccounts,
        SUM(CASE WHEN two_factor_enabled = 1 THEN 1 ELSE 0 END) AS mfaEnabledAccounts
      FROM useraccount
    `);

    // 3. Recent Staff Registrations
    const [recentStaff] = await pool.query(`
      SELECT staff_id, staff_number, full_name, designation, department, email, date_joined, status
      FROM staff
      ORDER BY staff_id DESC
      LIMIT 5
    `);

    // 4. Recently Created User Accounts
    const [recentAccounts] = await pool.query(`
      SELECT u.user_id, u.username, u.role, u.account_status, u.created_at,
             s.staff_number, s.full_name
      FROM useraccount u
      JOIN staff s ON u.staff_id = s.staff_id
      ORDER BY u.created_at DESC
      LIMIT 5
    `);

    // 5. Pending Activations
    const [pendingActivations] = await pool.query(`
      SELECT u.user_id, u.username, u.role, u.created_at,
             s.staff_number, s.full_name, s.email
      FROM useraccount u
      JOIN staff s ON u.staff_id = s.staff_id
      WHERE u.account_status = 'PENDING_ACTIVATION'
      ORDER BY u.created_at DESC
      LIMIT 5
    `);

    // 6. Recent Account Security Events (from audit_logs)
    const [recentSecurityEvents] = await pool.query(`
      SELECT a.log_id, a.user_id, a.action_type, a.ip_address, a.details, a.created_at,
             u.username, u.role
      FROM audit_logs a
      LEFT JOIN useraccount u ON a.user_id = u.user_id
      ORDER BY a.created_at DESC
      LIMIT 10
    `);

    const stats = {
      totalStaff: Number(staffCounts[0].totalStaff || 0),
      activeStaff: Number(staffCounts[0].activeStaff || 0),
      totalAccounts: Number(accountCounts[0].totalAccounts || 0),
      activeAccounts: Number(accountCounts[0].activeAccounts || 0),
      pendingActivation: Number(accountCounts[0].pendingActivation || 0),
      pendingMfaSetup: Number(accountCounts[0].pendingMfaSetup || 0),
      disabledAccounts: Number(accountCounts[0].disabledAccounts || 0),
      mfaEnabledAccounts: Number(accountCounts[0].mfaEnabledAccounts || 0)
    };

    return res.status(200).json({
      success: true,
      data: {
        stats,
        recentStaff,
        recentAccounts,
        pendingActivations,
        recentSecurityEvents
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAdminSummary
};
