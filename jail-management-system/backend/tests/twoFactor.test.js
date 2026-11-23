const test = require('node:test');
const assert = require('node:assert');
const { generateTotpSetup, verifyTotpToken } = require('../src/services/twoFactorService');
const { encryptSecret, decryptSecret, hashToken, timingSafeEqual } = require('../src/utils/cryptoUtils');
const { createSecureToken, generateRecoveryCodes } = require('../src/utils/tokenUtils');
const otplib = require('otplib');

const authenticator = otplib.authenticator || otplib.default?.authenticator || otplib;

test('Two-Factor Authentication Unit Tests', async (t) => {
  await t.test('Secret Encryption and Decryption roundtrip with AES-256-GCM', () => {
    const rawSecret = 'JBSWY3DPEHPK3PXP';
    const encrypted = encryptSecret(rawSecret);
    assert.ok(encrypted);
    assert.notStrictEqual(encrypted, rawSecret);
    assert.strictEqual(encrypted.split(':').length, 3, 'Payload should have iv:authTag:ciphertext');

    const decrypted = decryptSecret(encrypted);
    assert.strictEqual(decrypted, rawSecret);
  });

  await t.test('TOTP Generation and Verification with valid token', async () => {
    const setup = await generateTotpSetup('officer_test');
    assert.ok(setup.secret);
    assert.ok(setup.encryptedSecret);
    assert.ok(setup.qrCodeUrl.startsWith('data:image/png;base64,'));

    // Generate valid TOTP token using the plain secret
    const validToken = typeof otplib.generateSync === 'function'
      ? otplib.generateSync({ secret: setup.secret })
      : authenticator.generate(setup.secret);
    const isValid = await verifyTotpToken(validToken, setup.encryptedSecret);
    assert.strictEqual(isValid, true, 'Valid TOTP token should verify successfully');

    // Invalid token should fail
    const isInvalid = await verifyTotpToken('000000', setup.encryptedSecret);
    assert.strictEqual(isInvalid, false, 'Invalid TOTP token must fail');
  });

  await t.test('Secure Token and Recovery Codes Generation', () => {
    const { rawToken, tokenHash } = createSecureToken();
    assert.ok(rawToken.length >= 64);
    assert.strictEqual(tokenHash, hashToken(rawToken));

    const recoveryCodes = generateRecoveryCodes(8);
    assert.strictEqual(recoveryCodes.length, 8);
    recoveryCodes.forEach(code => {
      assert.match(code, /^[0-9A-F]{4}-[0-9A-F]{4}$/);
    });
  });

  await t.test('Constant-time comparison', () => {
    assert.strictEqual(timingSafeEqual('hash123', 'hash123'), true);
    assert.strictEqual(timingSafeEqual('hash123', 'hash456'), false);
  });
});
