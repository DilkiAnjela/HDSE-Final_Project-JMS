const crypto = require('crypto');
require('dotenv').config();

const ALGORITHM = 'aes-256-gcm';
const RAW_KEY = process.env.TOTP_ENCRYPTION_KEY;

let keyBuffer;
if (RAW_KEY && RAW_KEY.length === 64) {
  keyBuffer = Buffer.from(RAW_KEY, 'hex');
} else {
  console.warn('WARNING: TOTP_ENCRYPTION_KEY is missing or invalid. Using fallback for non-production initialization.');
  keyBuffer = crypto.scryptSync(RAW_KEY || 'default_secure_passphrase_for_dev_key', 'salt', 32);
}

/**
 * Encrypts a plaintext string using AES-256-GCM
 * @param {string} plaintext
 * @returns {string} iv:authTag:ciphertext
 */
function encryptSecret(plaintext) {
  if (!plaintext) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypts an AES-256-GCM encrypted string
 * @param {string} encryptedPayload
 * @returns {string} plaintext
 */
function decryptSecret(encryptedPayload) {
  if (!encryptedPayload) return null;
  const parts = encryptedPayload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format');
  }

  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encryptedText = parts[2];

  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Creates a cryptographically secure random token
 * @param {number} bytes
 * @returns {string}
 */
function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Computes SHA-256 hash of a string (e.g. for token lookups)
 * @param {string} data
 * @returns {string}
 */
function hashToken(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Compares two strings in constant time
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = {
  encryptSecret,
  decryptSecret,
  generateRandomToken,
  hashToken,
  timingSafeEqual
};
