const otplib = require('otplib');
const QRCode = require('qrcode');
const { encryptSecret, decryptSecret, hashToken } = require('../utils/cryptoUtils');
const { generateRecoveryCodes } = require('../utils/tokenUtils');
const pool = require('../config/database');
const { generateNextCode } = require('./idGeneratorService');

/**
 * Generates a unique TOTP secret and QR code for Google Authenticator setup
 * @param {string} username
 * @returns {Promise<{secret: string, encryptedSecret: string, qrCodeUrl: string}>}
 */
async function generateTotpSetup(username) {
  const secret = otplib.generateSecret ? otplib.generateSecret() : (otplib.authenticator?.generateSecret ? otplib.authenticator.generateSecret() : '');
  const issuer = 'Smart Jail Management System';

  let otpauthUrl;
  if (typeof otplib.generateURI === 'function') {
    otpauthUrl = otplib.generateURI({ issuer, label: username, secret });
  } else if (otplib.authenticator?.keyuri) {
    otpauthUrl = otplib.authenticator.keyuri(username, issuer, secret);
  } else {
    otpauthUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(username)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
  }

  const qrCodeUrl = await QRCode.toDataURL(otpauthUrl);
  const encryptedSecret = encryptSecret(secret);

  return {
    secret,
    encryptedSecret,
    qrCodeUrl
  };
}

/**
 * Verifies a 6-digit TOTP code against an encrypted secret with optional replay protection
 * @param {string} token
 * @param {string} encryptedSecret
 * @param {number|null} [userId] - If provided, checks and updates last_totp_timestep to prevent replay attacks
 * @returns {Promise<boolean>|boolean}
 */
async function verifyTotpToken(token, encryptedSecret, userId = null) {
  try {
    if (!token || !encryptedSecret) return false;
    const plainSecret = decryptSecret(encryptedSecret);
    if (!plainSecret) return false;

    const cleanToken = String(token).trim();
    if (cleanToken.length !== 6 || !/^\d{6}$/.test(cleanToken)) {
      return false;
    }

    let isValid = false;
    let acceptedStep = null;

    if (typeof otplib.verifySync === 'function') {
      const result = otplib.verifySync({ token: cleanToken, secret: plainSecret });
      isValid = Boolean(result && result.valid === true);
      if (isValid && result.timeStep) {
        acceptedStep = result.timeStep;
      }
    } else if (otplib.authenticator?.verify) {
      isValid = Boolean(otplib.authenticator.verify({ token: cleanToken, secret: plainSecret }));
      acceptedStep = Math.floor(Date.now() / 1000 / 30);
    }

    if (!isValid) return false;

    // If userId is provided, enforce replay protection against last accepted RFC 6238 time step
    if (userId) {
      const step = acceptedStep || Math.floor(Date.now() / 1000 / 30);
      const [updateResult] = await pool.execute(
        `UPDATE useraccount 
         SET last_totp_timestep = ? 
         WHERE user_id = ? AND (last_totp_timestep IS NULL OR last_totp_timestep < ?)`,
        [step, userId, step]
      );

      // If affectedRows is 0, this time step was already accepted previously or by a concurrent request
      if (updateResult.affectedRows === 0) {
        console.warn(`[Security] Replay attack detected for userId ${userId} at time step ${step}`);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Error verifying TOTP token:', error.message);
    return false;
  }
}

/**
 * Creates, hashes, and stores single-use recovery codes for a user
 * @param {number} userId
 * @returns {Promise<string[]>} Plaintext recovery codes to show user ONCE
 */
async function createMfaRecoveryCodes(userId) {
  const rawCodes = generateRecoveryCodes(8);

  // Invalidate any old unused recovery codes
  await pool.execute(
    'UPDATE mfa_recovery_codes SET is_used = 1 WHERE user_id = ? AND is_used = 0',
    [userId]
  );

  // Insert newly generated codes
  for (const code of rawCodes) {
    const codeId = await generateNextCode('MFA_RECOVERY');
    const codeHash = hashToken(code);
    await pool.execute(
      'INSERT INTO mfa_recovery_codes (code_id, user_id, code_hash, is_used, created_at) VALUES (?, ?, ?, 0, NOW())',
      [codeId, userId, codeHash]
    );
  }

  return rawCodes;
}

/**
 * Atomically verifies and consumes a single-use recovery code to prevent race conditions
 * @param {number} userId
 * @param {string} code
 * @returns {Promise<boolean>}
 */
async function verifyAndConsumeRecoveryCode(userId, code) {
  if (!code) return false;
  const cleanCode = String(code).trim().toUpperCase();
  const codeHash = hashToken(cleanCode);

  // Single-statement atomic update: succeeds only if is_used is currently 0
  const [result] = await pool.execute(
    'UPDATE mfa_recovery_codes SET is_used = 1 WHERE user_id = ? AND code_hash = ? AND is_used = 0',
    [userId, codeHash]
  );

  return result.affectedRows === 1;
}

module.exports = {
  generateTotpSetup,
  verifyTotpToken,
  createMfaRecoveryCodes,
  verifyAndConsumeRecoveryCode
};
