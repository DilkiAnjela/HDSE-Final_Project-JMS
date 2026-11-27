'use strict';

const pool = require('../config/database');
const { createSecureToken } = require('../utils/tokenUtils');
const { hashToken } = require('../utils/cryptoUtils');
const { generateResetPasswordEmail } = require('../templates/resetPasswordEmail');
const { sendEmail } = require('./emailService');
const { TOKEN_EXPIRY_MINUTES } = require('../config/security');
const { hashPassword, verifyPassword, validatePasswordStrength } = require('./passwordService');
const { generateNextCode } = require('./idGeneratorService');
require('dotenv').config();

const GENERIC_RESET_MESSAGE = "If an account exists with this email address, you will receive a password reset link shortly.";

/**
 * Initiates a password reset request for a staff user
 * @param {string} identifier (email or username)
 * @returns {Promise<{success: boolean, message: string}>}
 */
async function initiatePasswordReset(identifier) {
  if (!identifier || typeof identifier !== 'string') {
    return { success: true, message: GENERIC_RESET_MESSAGE };
  }

  const cleanIdentifier = identifier.trim();

  // Find user by registered staff email or username
  const [users] = await pool.query(
    `SELECT u.user_id, u.username, u.account_status, s.full_name, s.email, s.status AS staff_status
     FROM useraccount u
     JOIN staff s ON u.staff_id = s.staff_id
     WHERE (LOWER(s.email) = LOWER(?) OR LOWER(u.username) = LOWER(?))`,
    [cleanIdentifier, cleanIdentifier]
  );

  // Generic response to prevent user enumeration
  if (users.length === 0) {
    return { success: true, message: GENERIC_RESET_MESSAGE };
  }

  const user = users[0];

  // Inactive or disabled accounts cannot reset password
  if (user.account_status === 'DISABLED' || user.staff_status !== 'ACTIVE' || !user.email) {
    return { success: true, message: GENERIC_RESET_MESSAGE };
  }

  // Generate 32 bytes cryptographically secure random token and SHA-256 hash
  const { rawToken, tokenHash } = createSecureToken();

  // Invalidate previous unused reset tokens for this user
  await pool.execute(
    'UPDATE password_reset_tokens SET is_used = 1, used_at = NOW() WHERE user_id = ? AND is_used = 0',
    [user.user_id]
  );

  // Insert hashed token with 15-minute expiry
  const resetId = await generateNextCode('PASSWORD_RESET');
  await pool.execute(
    `INSERT INTO password_reset_tokens (reset_id, user_id, token_hash, expires_at, is_used, created_at)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 0, NOW())`,
    [resetId, user.user_id, tokenHash, TOKEN_EXPIRY_MINUTES]
  );

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

  const emailContent = generateResetPasswordEmail({
    fullName: user.full_name,
    username: user.username,
    resetUrl
  });

  // Dispatch email delivery via Gmail SMTP asynchronously to avoid blocking the HTTP response
  sendEmail({
    to: user.email,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text
  })
    .then(() => {
      console.log(`[RecoveryService] Password reset notification dispatched to registered email.`);
    })
    .catch((err) => {
      console.error('[RecoveryService] Password reset email dispatch failed:', err.message);
    });

  return {
    success: true,
    message: GENERIC_RESET_MESSAGE
  };
}

/**
 * Validates a password reset token
 * @param {string} rawToken
 * @returns {Promise<{isValid: boolean, error?: string, username?: string, fullName?: string}>}
 */
async function validatePasswordResetToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') {
    return { isValid: false, error: 'Reset token is required.' };
  }

  const tokenHash = hashToken(rawToken.trim());

  const [rows] = await pool.query(
    `SELECT r.reset_id, r.user_id, r.expires_at, r.is_used,
            u.username, u.account_status, s.full_name, s.status AS staff_status
     FROM password_reset_tokens r
     JOIN useraccount u ON r.user_id = u.user_id
     JOIN staff s ON u.staff_id = s.staff_id
     WHERE r.token_hash = ?`,
    [tokenHash]
  );

  if (rows.length === 0) {
    return { isValid: false, error: 'Invalid or unrecognized reset token.' };
  }

  const record = rows[0];

  if (record.is_used) {
    return { isValid: false, error: 'This password reset link has already been used.' };
  }

  if (new Date(record.expires_at) < new Date()) {
    return { isValid: false, error: 'This password reset link has expired (valid for 15 minutes).' };
  }

  if (record.account_status === 'DISABLED' || record.staff_status !== 'ACTIVE') {
    return { isValid: false, error: 'Account is inactive or disabled.' };
  }

  return {
    isValid: true,
    username: record.username,
    fullName: record.full_name
  };
}

/**
 * Executes password reset with transaction and row-level locking
 * @param {string} rawToken
 * @param {string} newPassword
 * @returns {Promise<{userId: number, username: string}>}
 */
async function executePasswordReset(rawToken, newPassword) {
  if (!rawToken || typeof rawToken !== 'string') {
    const error = new Error('Reset token is required.');
    error.statusCode = 400;
    throw error;
  }

  // Validate password strength against strict institutional requirements
  const strength = validatePasswordStrength(newPassword);
  if (!strength.isValid) {
    const error = new Error(strength.error);
    error.statusCode = 400;
    throw error;
  }

  const tokenHash = hashToken(rawToken.trim());
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Lock reset token record FOR UPDATE to prevent race conditions & token reuse
    const [rows] = await connection.query(
      `SELECT r.reset_id, r.user_id, r.expires_at, r.is_used,
              u.username, u.password_hash, u.account_status, s.email, s.full_name, s.status AS staff_status
       FROM password_reset_tokens r
       JOIN useraccount u ON r.user_id = u.user_id
       JOIN staff s ON u.staff_id = s.staff_id
       WHERE r.token_hash = ?
       FOR UPDATE`,
      [tokenHash]
    );

    if (rows.length === 0) {
      await connection.rollback();
      const error = new Error('Invalid or unrecognized reset token.');
      error.statusCode = 400;
      throw error;
    }

    const record = rows[0];

    if (record.is_used) {
      await connection.rollback();
      const error = new Error('This password reset link has already been used.');
      error.statusCode = 400;
      throw error;
    }

    if (new Date(record.expires_at) < new Date()) {
      await connection.rollback();
      const error = new Error('This password reset link has expired (valid for 15 minutes).');
      error.statusCode = 400;
      throw error;
    }

    if (record.account_status === 'DISABLED' || record.staff_status !== 'ACTIVE') {
      await connection.rollback();
      const error = new Error('Access denied. Account is inactive or disabled.');
      error.statusCode = 403;
      throw error;
    }

    // 2. Prevent setting password to the same as current password
    if (record.password_hash) {
      const isSamePassword = await verifyPassword(record.password_hash, newPassword);
      if (isSamePassword) {
        await connection.rollback();
        const error = new Error('New password cannot be the same as your current password.');
        error.statusCode = 400;
        throw error;
      }
    }

    // 3. Hash new password with Argon2id
    const passwordHash = await hashPassword(newPassword);

    // 4. Consume reset token atomically
    const [tokenUpdate] = await connection.execute(
      'UPDATE password_reset_tokens SET is_used = 1, used_at = NOW() WHERE reset_id = ? AND is_used = 0',
      [record.reset_id]
    );

    if (tokenUpdate.affectedRows === 0) {
      await connection.rollback();
      const error = new Error('This password reset link has already been used.');
      error.statusCode = 400;
      throw error;
    }

    // Invalidate any other outstanding unused reset tokens for this user
    await connection.execute(
      'UPDATE password_reset_tokens SET is_used = 1, used_at = NOW() WHERE user_id = ? AND is_used = 0',
      [record.user_id]
    );

    // 5. Update useraccount with new Argon2id password hash, reset lockout/attempts
    await connection.execute(
      `UPDATE useraccount 
       SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL, updated_at = NOW() 
       WHERE user_id = ?`,
      [passwordHash, record.user_id]
    );

    await connection.commit();

    // 6. Revoke active sessions for this user from sessions table
    try {
      await pool.execute(
        'DELETE FROM sessions WHERE data LIKE ?',
        [`%"userId":${record.user_id}%`]
      );
    } catch (sessionErr) {
      console.warn('[RecoveryService] Session revocation notice:', sessionErr.message);
    }

    // 7. Send confirmation email alert
    if (record.email) {
      sendEmail({
        to: record.email,
        subject: 'Security Alert: Password Changed for Your Jail Management Account',
        html: `<p>Dear ${record.full_name},</p><p>The password for your Smart Jail Management System account (<strong>${record.username}</strong>) was recently reset.</p><p>If you did not perform this action, please alert your system administrator immediately.</p>`,
        text: `Dear ${record.full_name},\n\nThe password for your account (${record.username}) was recently reset. If you did not perform this action, alert your administrator immediately.`
      }).catch((e) => console.error('[RecoveryService] Security alert email notice:', e.message));
    }

    return {
      userId: record.user_id,
      username: record.username
    };

  } catch (error) {
    if (connection) await connection.rollback();
    throw error;
  } finally {
    if (connection) connection.release();
  }
}

module.exports = {
  initiatePasswordReset,
  validatePasswordResetToken,
  executePasswordReset
};
