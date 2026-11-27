const pool = require('../config/database');
const { createSecureToken } = require('../utils/tokenUtils');
const { hashToken } = require('../utils/cryptoUtils');
const { generateActivationEmail } = require('../templates/activationEmail');
const { sendEmail } = require('./emailService');
const { ACTIVATION_TOKEN_EXPIRY_HOURS } = require('../config/security');
const { generateNextCode } = require('./idGeneratorService');
require('dotenv').config();

/**
 * Creates an activation invitation token and sends the activation email
 * @param {Object} params
 * @param {number} params.userId
 * @param {string} params.email
 * @param {string} params.fullName
 * @param {string} params.username
 * @returns {Promise<{success: boolean, rawToken: string, outboxId?: number, emailDelivered: boolean}>}
 */
async function issueActivationInvitation({ userId, email, fullName, username }) {
  const { rawToken, tokenHash } = createSecureToken();

  // Invalidate previous unused activation tokens for this user
  await pool.execute(
    'UPDATE account_activation_tokens SET is_used = 1 WHERE user_id = ? AND is_used = 0',
    [userId]
  );

  // Store hashed token with 24-hour expiry
  const tokenId = await generateNextCode('ACTIVATION_TOKEN');
  await pool.execute(
    `INSERT INTO account_activation_tokens (token_id, user_id, token_hash, expires_at, is_used, created_at)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR), 0, NOW())`,
    [tokenId, userId, tokenHash, ACTIVATION_TOKEN_EXPIRY_HOURS || 24]
  );

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const activationUrl = `${frontendUrl}/activate?token=${rawToken}`;

  // Role-specific invitation email templates
  let emailContent;
  try {
    const [userRows] = await pool.query(
      `SELECT u.role, p.prison_name 
       FROM useraccount u 
       JOIN staff s ON u.staff_id = s.staff_id 
       LEFT JOIN prison p ON s.prison_id = p.prison_id 
       WHERE u.user_id = ?`,
      [userId]
    );
    const userMeta = userRows[0] || {};
    if (userMeta.role === 'PRISON_OFFICER') {
      const { generateOfficerInvitationEmail } = require('../templates/officerInvitationEmail');
      emailContent = generateOfficerInvitationEmail({
        fullName,
        username,
        prisonName: userMeta.prison_name || 'Assigned Prison Facility',
        activationUrl
      });
    } else if (userMeta.role === 'LEGAL_OFFICER') {
      const { generateLegalOfficerInvitationEmail } = require('../templates/legalOfficerInvitationEmail');
      emailContent = generateLegalOfficerInvitationEmail({
        fullName,
        username,
        prisonName: userMeta.prison_name || 'Department of Prisons Legal Division',
        activationUrl
      });
    } else if (userMeta.role === 'MEDICAL_OFFICER') {
      const { generateMedicalOfficerInvitationEmail } = require('../templates/medicalOfficerInvitationEmail');
      emailContent = generateMedicalOfficerInvitationEmail({
        fullName,
        username,
        prisonName: userMeta.prison_name || 'Department of Prisons Medical Infirmary',
        activationUrl
      });
    } else if (userMeta.role === 'REHABILITATION_OFFICER') {
      const { generateRehabilitationOfficerInvitationEmail } = require('../templates/rehabilitationOfficerInvitationEmail');
      emailContent = generateRehabilitationOfficerInvitationEmail({
        fullName,
        username,
        prisonName: userMeta.prison_name || 'Department of Prisons Rehabilitation Division',
        activationUrl
      });
    } else if (userMeta.role === 'SYSTEM_ADMIN') {
      const { generateAdminInvitationEmail } = require('../templates/adminInvitationEmail');
      emailContent = generateAdminInvitationEmail({
        fullName,
        username,
        activationUrl
      });
    } else {
      emailContent = generateActivationEmail({
        fullName,
        username,
        activationUrl
      });
    }
  } catch (tmplErr) {
    emailContent = generateActivationEmail({
      fullName,
      username,
      activationUrl
    });
  }

  const emailResult = await sendEmail({
    to: email,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text
  });

  return {
    success: true,
    outboxId: emailResult.outboxId,
    emailDelivered: emailResult.success
  };
}

/**
 * Validates an activation token
 * @param {string} rawToken
 * @returns {Promise<{isValid: boolean, user?: Object, error?: string}>}
 */
async function validateActivationToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') {
    return { isValid: false, error: 'Activation token is required.' };
  }

  const tokenHash = hashToken(rawToken.trim());

  const [rows] = await pool.query(
    `SELECT t.token_id, t.user_id, t.expires_at, t.is_used,
            u.username, u.account_status, u.role,
            s.full_name, s.email, s.staff_number
     FROM account_activation_tokens t
     JOIN useraccount u ON t.user_id = u.user_id
     JOIN staff s ON u.staff_id = s.staff_id
     WHERE t.token_hash = ?`,
    [tokenHash]
  );

  if (rows.length === 0) {
    return { isValid: false, error: 'Invalid or unrecognized activation link.' };
  }

  const record = rows[0];

  if (record.is_used) {
    return { isValid: false, error: 'This activation link has already been used.' };
  }

  if (new Date(record.expires_at) < new Date()) {
    return { isValid: false, error: 'This activation link has expired (valid for 30 minutes).' };
  }

  return {
    isValid: true,
    user: {
      tokenId: record.token_id,
      userId: record.user_id,
      username: record.username,
      fullName: record.full_name,
      email: record.email,
      staffNumber: record.staff_number,
      accountStatus: record.account_status,
      role: record.role
    }
  };
}

/**
 * Marks an activation token as used
 * @param {number} tokenId
 */
async function markActivationTokenUsed(tokenId) {
  await pool.execute('UPDATE account_activation_tokens SET is_used = 1 WHERE token_id = ?', [tokenId]);
}

module.exports = {
  issueActivationInvitation,
  validateActivationToken,
  markActivationTokenUsed
};
