const pool = require('../config/database');
const { generateNextCode } = require('./idGeneratorService');

/**
 * Records an audit log entry in the MySQL audit_logs table
 * @param {Object} params
 * @param {number|null} params.userId
 * @param {string} params.actionType
 * @param {string} [params.ipAddress]
 * @param {string} [params.userAgent]
 * @param {Object|string} [params.details]
 */
async function logAuditEvent({
  userId = null,
  actionType,
  ipAddress = null,
  userAgent = null,
  details = null
}) {
  try {
    const detailsString = typeof details === 'object' && details !== null
      ? JSON.stringify(details)
      : (details || null);

    const cleanIp = ipAddress ? String(ipAddress).slice(0, 45) : null;

    const logId = await generateNextCode('AUDIT_LOG');
    await pool.execute(
      `INSERT INTO audit_logs (log_id, user_id, action_type, ip_address, user_agent, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [logId, userId, actionType, cleanIp, userAgent ? String(userAgent).slice(0, 500) : null, detailsString]
    );
  } catch (error) {
    console.error('Failed to write audit log to MySQL:', error.message);
  }
}

/**
 * Retrieves audit logs with optional filters and pagination
 */
async function getAuditLogs({ limit = 50, offset = 0, userId = null, actionType = null }) {
  try {
    let query = `
      SELECT a.log_id, a.user_id, a.action_type, a.ip_address, a.user_agent, a.details, a.created_at,
             u.username, u.role, s.full_name, s.staff_number
      FROM audit_logs a
      LEFT JOIN useraccount u ON a.user_id = u.user_id
      LEFT JOIN staff s ON u.staff_id = s.staff_id
      WHERE 1=1
    `;
    const params = [];

    if (userId) {
      query += ' AND a.user_id = ?';
      params.push(userId);
    }
    if (actionType) {
      query += ' AND a.action_type = ?';
      params.push(actionType);
    }

    query += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);
    return rows;
  } catch (error) {
    console.error('Failed to fetch audit logs:', error.message);
    throw error;
  }
}

module.exports = {
  logAuditEvent,
  getAuditLogs
};