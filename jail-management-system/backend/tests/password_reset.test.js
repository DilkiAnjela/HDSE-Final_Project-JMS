'use strict';

const test = require('node:test');
const assert = require('node:assert');
const {
  validatePasswordStrength,
  hashPassword,
  verifyPassword
} = require('../src/services/passwordService');
const {
  forgotPasswordSchema,
  validateResetTokenSchema,
  resetPasswordSchema
} = require('../src/validators/authValidator');
const { createSecureToken } = require('../src/utils/tokenUtils');
const { hashToken } = require('../src/utils/cryptoUtils');
const { generateResetPasswordEmail } = require('../src/templates/resetPasswordEmail');

test('Password Reset Unit & Security Tests', async (t) => {
  await t.test('1. Cryptographic Token Generation (32 bytes entropy, SHA-256 hash)', () => {
    const { rawToken, tokenHash } = createSecureToken();
    assert.strictEqual(typeof rawToken, 'string');
    assert.strictEqual(rawToken.length, 64, 'Raw token should be 64 hex characters (32 bytes)');
    assert.strictEqual(typeof tokenHash, 'string');
    assert.strictEqual(tokenHash.length, 64, 'SHA-256 hash should be 64 hex characters');

    // Deterministic hashing check
    const computedHash = hashToken(rawToken);
    assert.strictEqual(computedHash, tokenHash);
  });

  await t.test('2. Forgot Password Zod Validation', () => {
    // Valid input
    const valid = forgotPasswordSchema.safeParse({ identifier: 'officer@jail.gov.lk' });
    assert.strictEqual(valid.success, true);

    // Empty input
    const empty = forgotPasswordSchema.safeParse({ identifier: '' });
    assert.strictEqual(empty.success, false);
  });

  await t.test('3. Validate Reset Token Schema', () => {
    const valid = validateResetTokenSchema.safeParse({ token: 'abc1234567890def' });
    assert.strictEqual(valid.success, true);

    const empty = validateResetTokenSchema.safeParse({ token: '' });
    assert.strictEqual(empty.success, false);
  });

  await t.test('4. Reset Password Validation Rules (Min 12 chars, upper, lower, digit, special, match)', () => {
    // Too short (< 12 chars)
    const tooShort = resetPasswordSchema.safeParse({
      token: 'validtoken123',
      password: 'Short1!pass',
      confirmPassword: 'Short1!pass'
    });
    assert.strictEqual(tooShort.success, false, 'Passwords under 12 characters should be rejected');

    // Missing uppercase
    const noUpper = resetPasswordSchema.safeParse({
      token: 'validtoken123',
      password: 'lowercase12345#',
      confirmPassword: 'lowercase12345#'
    });
    assert.strictEqual(noUpper.success, false, 'Missing uppercase should be rejected');

    // Missing lowercase
    const noLower = resetPasswordSchema.safeParse({
      token: 'validtoken123',
      password: 'UPPERCASE12345#',
      confirmPassword: 'UPPERCASE12345#'
    });
    assert.strictEqual(noLower.success, false, 'Missing lowercase should be rejected');

    // Missing number
    const noNum = resetPasswordSchema.safeParse({
      token: 'validtoken123',
      password: 'NoNumberPassWord!#',
      confirmPassword: 'NoNumberPassWord!#'
    });
    assert.strictEqual(noNum.success, false, 'Missing number should be rejected');

    // Missing special character
    const noSpecial = resetPasswordSchema.safeParse({
      token: 'validtoken123',
      password: 'NoSpecialChar12345',
      confirmPassword: 'NoSpecialChar12345'
    });
    assert.strictEqual(noSpecial.success, false, 'Missing special char should be rejected');

    // Mismatched passwords
    const mismatch = resetPasswordSchema.safeParse({
      token: 'validtoken123',
      password: 'ValidPassword@2026',
      confirmPassword: 'DifferentPassword@2026'
    });
    assert.strictEqual(mismatch.success, false, 'Mismatched passwords must be rejected');

    // Valid password (12+ characters, all categories, matching)
    const valid = resetPasswordSchema.safeParse({
      token: 'validtoken123',
      password: 'SecureJmsAdmin#2026!',
      confirmPassword: 'SecureJmsAdmin#2026!'
    });
    assert.strictEqual(valid.success, true, 'Compliant password should be accepted');
  });

  await t.test('5. Argon2id Password Hashing & Verification', async () => {
    const rawPassword = 'SecureAdmin#2026!Pass';
    const hash = await hashPassword(rawPassword);

    assert.ok(hash.startsWith('$argon2id$'), 'Hash must use Argon2id variant');
    const isMatch = await verifyPassword(hash, rawPassword);
    assert.strictEqual(isMatch, true, 'Plaintext must verify against Argon2id hash');

    const wrongMatch = await verifyPassword(hash, 'DifferentPassword#123');
    assert.strictEqual(wrongMatch, false, 'Wrong password must be rejected');
  });

  await t.test('6. Email Template Generation Content & Security', () => {
    const email = generateResetPasswordEmail({
      fullName: 'Dilki De Silva',
      username: 'dilki',
      resetUrl: 'http://localhost:5173/reset-password?token=0123456789abcdef'
    });

    assert.strictEqual(email.subject, 'Smart Jail Management System - Password Reset Request');
    assert.ok(email.text.includes('Smart Jail Management System'));
    assert.ok(email.text.includes('15 minutes'));
    assert.ok(email.html.includes('RESET PASSWORD'));
    assert.ok(email.html.includes('http://localhost:5173/reset-password?token=0123456789abcdef'));
    // Ensure no passwords or sensitive tokens are exposed in raw content
    assert.ok(!email.text.includes('password_hash'));
  });
});
