const crypto = require('crypto');
const { generateRandomToken, hashToken } = require('./cryptoUtils');

/**
 * Creates an activation or reset token pair:
 * - rawToken: Sent to user via email/URL
 * - tokenHash: Stored in database for safe lookup
 */
function createSecureToken() {
  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Generates an array of secure 8-character recovery codes
 * @param {number} count
 * @returns {string[]}
 */
function generateRecoveryCodes(count = 8) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    // 8-character alphanumeric string grouped as XXXX-XXXX
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    codes.push(formatted);
  }
  return codes;
}

module.exports = {
  createSecureToken,
  generateRecoveryCodes
};
