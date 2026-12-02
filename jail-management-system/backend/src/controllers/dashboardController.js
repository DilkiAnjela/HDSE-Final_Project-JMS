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

/**
 * GET /api/dashboard/admin/audit-logs
 * Searchable & filterable central audit log viewer for SYSTEM_ADMIN
 */
async function getAdminAuditLogs(req, res, next) {
  try {
    const { search = '', actionType = '', page = 1, limit = 25 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const offset = (pageNum - 1) * pageSize;

    const whereClauses = ['1=1'];
    const params = [];

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      whereClauses.push('(a.log_id LIKE ? OR a.action_type LIKE ? OR COALESCE(u.username, \'\') LIKE ? OR COALESCE(s.full_name, \'\') LIKE ? OR COALESCE(a.details, \'\') LIKE ?)');
      params.push(term, term, term, term, term);
    }

    if (actionType && actionType.trim()) {
      whereClauses.push('a.action_type = ?');
      params.push(actionType.trim());
    }

    const whereSql = whereClauses.join(' AND ');

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM audit_logs a
       LEFT JOIN useraccount u ON a.user_id = u.user_id
       LEFT JOIN staff s ON u.staff_id = s.staff_id
       WHERE ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await pool.query(
      `SELECT a.log_id, a.user_id, a.action_type, a.ip_address, a.user_agent, a.details, a.created_at,
              u.username, u.role, s.full_name, s.staff_number
       FROM audit_logs a
       LEFT JOIN useraccount u ON a.user_id = u.user_id
       LEFT JOIN staff s ON u.staff_id = s.staff_id
       WHERE ${whereSql}
       ORDER BY a.created_at DESC, a.log_id DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    const [actionTypeRows] = await pool.query(
      'SELECT DISTINCT action_type FROM audit_logs ORDER BY action_type ASC'
    );

    return res.status(200).json({
      success: true,
      data: rows,
      actionTypes: actionTypeRows.map(r => r.action_type),
      pagination: {
        total,
        page: pageNum,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/dashboard/admin/security
 * Real-time security monitoring data: locked/suspended/disabled accounts, authorized creators, recent auth failures
 */
async function getSecurityMonitoring(req, res, next) {
  try {
    const [lockedAccounts] = await pool.query(
      `SELECT u.user_id, u.username, u.role, u.account_status, u.failed_login_attempts, u.locked_until,
              s.staff_number, s.full_name, p.prison_name
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       LEFT JOIN prison p ON s.prison_id = p.prison_id
       WHERE u.locked_until IS NOT NULL AND u.locked_until > NOW()
       ORDER BY u.locked_until DESC`
    );

    const [restrictedAccounts] = await pool.query(
      `SELECT u.user_id, u.username, u.role, u.account_status, u.updated_at,
              s.staff_number, s.full_name, s.status AS employment_status, p.prison_name
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       LEFT JOIN prison p ON s.prison_id = p.prison_id
       WHERE u.account_status IN ('SUSPENDED', 'DISABLED')
       ORDER BY u.updated_at DESC
       LIMIT 25`
    );

    const [recentPrivilegeChanges] = await pool.query(
      `SELECT a.log_id, a.user_id, a.action_type, a.ip_address, a.details, a.created_at,
              u.username, u.role
       FROM audit_logs a
       LEFT JOIN useraccount u ON a.user_id = u.user_id
       WHERE a.action_type IN (
         'USER_ROLE_CHANGED', 'PRIVILEGED_ADMIN_ACCOUNT_CREATED',
         'ACCOUNT_DEACTIVATED', 'ACCOUNT_SUSPENDED', 'ACCOUNT_ACTIVATED', 'STAFF_DEACTIVATED'
       )
       ORDER BY a.created_at DESC
       LIMIT 15`
    );

    const [recentAuthFailures] = await pool.query(
      `SELECT a.log_id, a.user_id, a.action_type, a.ip_address, a.details, a.created_at,
              u.username, u.role
       FROM audit_logs a
       LEFT JOIN useraccount u ON a.user_id = u.user_id
       WHERE a.action_type LIKE '%FAILED%' OR a.action_type LIKE '%UNAUTHORIZED%' OR a.action_type LIKE '%MISMATCH%'
       ORDER BY a.created_at DESC
       LIMIT 20`
    );

    const [mfaSummary] = await pool.query(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN two_factor_enabled = 1 THEN 1 ELSE 0 END) AS mfaEnabled,
         SUM(CASE WHEN account_status = 'PENDING_ACTIVATION' THEN 1 ELSE 0 END) AS pendingActivation,
         SUM(CASE WHEN account_status = 'PENDING_MFA_SETUP' THEN 1 ELSE 0 END) AS pendingMfaSetup
       FROM useraccount`
    );

    return res.status(200).json({
      success: true,
      data: {
        lockedAccounts,
        restrictedAccounts,
        recentPrivilegeChanges,
        recentAuthFailures,
        summary: {
          totalAccounts: Number(mfaSummary[0]?.total || 0),
          mfaEnabled: Number(mfaSummary[0]?.mfaEnabled || 0),
          pendingActivation: Number(mfaSummary[0]?.pendingActivation || 0),
          pendingMfaSetup: Number(mfaSummary[0]?.pendingMfaSetup || 0),
          lockedCount: lockedAccounts.length,
          restrictedCount: restrictedAccounts.length
        }
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAdminSummary,
  getAdminAuditLogs,
  getSecurityMonitoring
};
