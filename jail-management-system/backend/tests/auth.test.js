const test = require('node:test');
const assert = require('node:assert');
const { validatePasswordStrength, hashPassword, verifyPassword } = require('../src/services/passwordService');
const { loginSchema, createPasswordSchema } = require('../src/validators/authValidator');

test('Authentication Service and Password Policy Tests', async (t) => {
  await t.test('Password Strength Validation enforces policy', () => {
    // Too short
    assert.strictEqual(validatePasswordStrength('Short1!').isValid, false);
    // Missing number
    assert.strictEqual(validatePasswordStrength('NoNumberPass!').isValid, false);
    // Missing uppercase
    assert.strictEqual(validatePasswordStrength('lowercase123!').isValid, false);
    // Missing special character
    assert.strictEqual(validatePasswordStrength('NoSpecialChar123').isValid, false);
    // Valid password
    assert.strictEqual(validatePasswordStrength('StrongPass#2026').isValid, true);
  });

  await t.test('Argon2id Hashing and Verification', async () => {
    const rawPass = 'InstitutionalAdmin#890';
    const hash = await hashPassword(rawPass);
    assert.ok(hash.startsWith('$argon2id$'));

    const isMatch = await verifyPassword(hash, rawPass);
    assert.strictEqual(isMatch, true);

    const isWrongMatch = await verifyPassword(hash, 'WrongPassword#123');
    assert.strictEqual(isWrongMatch, false);
  });

  await t.test('Login and Create Password Zod validation', () => {
    // Valid login schema
    const validLogin = loginSchema.safeParse({ username: 'officer1', password: 'SecretPassword123!' });
    assert.strictEqual(validLogin.success, true);

    // Passwords mismatch on createPassword
    const mismatched = createPasswordSchema.safeParse({
      token: 'tok123',
      password: 'PassWord123#',
      confirmPassword: 'DifferentPass#123'
    });
    assert.strictEqual(mismatched.success, false);
  });
});
