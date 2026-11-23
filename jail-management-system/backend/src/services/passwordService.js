const argon2 = require('argon2');
const { ARGON2_CONFIG, PASSWORD_POLICY } = require('../config/security');

/**
 * Validates password complexity according to institutional security policy
 * @param {string} password
 * @returns {{isValid: boolean, error?: string}}
 */
function validatePasswordStrength(password) {
  if (!password || typeof password !== 'string') {
    return { isValid: false, error: 'Password is required' };
  }
  if (password.length < PASSWORD_POLICY.MIN_LENGTH) {
    return { isValid: false, error: `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters long.` };
  }
  if (!PASSWORD_POLICY.REGEX.test(password)) {
    return { isValid: false, error: PASSWORD_POLICY.MESSAGE };
  }
  return { isValid: true };
}

/**
 * Hashes a plaintext password using Argon2id
 * @param {string} password
 * @returns {Promise<string>}
 */
async function hashPassword(password) {
  return await argon2.hash(password.trim(), {
    type: argon2.argon2id,
    memoryCost: ARGON2_CONFIG.memoryCost,
    timeCost: ARGON2_CONFIG.timeCost,
    parallelism: ARGON2_CONFIG.parallelism
  });
}

/**
 * Verifies a plaintext password against an Argon2 hash
 * @param {string} hash
 * @param {string} password
 * @returns {Promise<boolean>}
 */
async function verifyPassword(hash, password) {
  if (!hash || !password) return false;
  try {
    return await argon2.verify(hash, password.trim());
  } catch (error) {
    console.error('Password verification error:', error.message);
    return false;
  }
}

module.exports = {
  validatePasswordStrength,
  hashPassword,
  verifyPassword
};
