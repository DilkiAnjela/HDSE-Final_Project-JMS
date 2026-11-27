const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const test = require('node:test');
const assert = require('node:assert');
const otplib = require('otplib');
const argon2 = require('argon2');
const pool = require('../src/config/database');
const app = require('../src/app');
const http = require('http');
const { ARGON2_CONFIG } = require('../src/config/security');

function getTotpCode(secret) {
  if (typeof otplib.generateSync === 'function') {
    return otplib.generateSync({ secret });
  }
  return otplib.authenticator.generate(secret);
}

// Test-only credentials — never used in production
const TEST_ADMIN_USERNAME = 'test_admin_e2e';
const TEST_ADMIN_PASSWORD = 'TestAdmin@2026!';
const TEST_ADMIN_NIC = '999888777666';
const TEST_ADMIN_STAFF_NUM = 'E2E-ADM-001';
const TEST_OFFICER_USERNAME = 'officer_e2e_test';
const TEST_OFFICER_STAFF_NUM = 'STF-E2E-TEST';

// Helper to make HTTP requests with cookie and CSRF preservation
class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = [];
    this.csrfToken = null;
  }

  async request(method, path, body = null, customHeaders = {}) {
    const url = new URL(path, this.baseUrl);
    const headers = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'Origin': 'http://localhost:5173',
      ...customHeaders
    };

    if (this.cookies.length > 0) {
      headers['Cookie'] = this.cookies.join('; ');
    }

    if (this.csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const options = {
      method: method.toUpperCase(),
      headers
    };

    if (body && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      options.body = JSON.stringify(body);
    }

    const res = await fetch(url.toString(), options);
    
    // Capture set-cookie
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (setCookies.length === 0 && res.headers.get('set-cookie')) {
      setCookies.push(res.headers.get('set-cookie'));
    }
    if (setCookies.length > 0) {
      for (const sc of setCookies) {
        const cookiePart = sc.split(';')[0];
        const [cookieName] = cookiePart.split('=');
        this.cookies = this.cookies.filter(c => !c.startsWith(cookieName + '='));
        this.cookies.push(cookiePart);
      }
    }

    // Capture X-CSRF-Token
    const newCsrf = res.headers.get('x-csrf-token');
    if (newCsrf) {
      this.csrfToken = newCsrf;
    }

    let data = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    return {
      status: res.status,
      headers: res.headers,
      data
    };
  }

  async get(path, headers = {}) {
    return this.request('GET', path, null, headers);
  }

  async post(path, body = null, headers = {}) {
    if (!this.csrfToken) {
      await this.get('/api/auth/csrf');
    }
    return this.request('POST', path, body, headers);
  }
}

test('Comprehensive End-to-End Authentication Workflow Verification', async (t) => {
  let server;
  let port;
  let client;
  let testAdminStaffId = null;
  let testAdminUserId = null;

  // Spin up test HTTP server
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      port = server.address().port;
      client = new TestClient(`http://127.0.0.1:${port}`);
      resolve();
    });
  });

  // Create an isolated test admin account directly in the database
  const passwordHash = await argon2.hash(TEST_ADMIN_PASSWORD, ARGON2_CONFIG);

  // Clean up any leftover test data from previous runs
  await pool.execute('DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME]);
  await pool.execute('DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME]);
  await pool.execute('DELETE FROM useraccount WHERE username IN (?, ?)', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME]);
  await pool.execute('DELETE FROM staff WHERE staff_number IN (?, ?)', [TEST_ADMIN_STAFF_NUM, TEST_OFFICER_STAFF_NUM]);

  // Create test admin staff record
  const { generateCustomId } = require('../src/services/idGeneratorService');
  testAdminStaffId = await generateCustomId('staff', pool);
  await pool.execute(
    `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, phone, email, date_joined, status, prison_id)
     VALUES (?, ?, 'E2E Test Admin', ?, '1990-01-01', 'MALE', 'System Administrator', 'IT', '0700000000', 'e2e.admin@test.local', '2024-01-01', 'ACTIVE', 'PRN001')`,
    [testAdminStaffId, TEST_ADMIN_STAFF_NUM, TEST_ADMIN_NIC]
  );

  // Create test admin useraccount in PENDING_MFA_SETUP state
  testAdminUserId = await generateCustomId('useraccount', pool);
  await pool.execute(
    `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, two_factor_secret_encrypted, failed_login_attempts, locked_until, account_status, last_login, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'SYSTEM_ADMIN', 0, NULL, 0, NULL, 'PENDING_MFA_SETUP', NULL, NOW(), NOW())`,
    [testAdminUserId, testAdminStaffId, TEST_ADMIN_USERNAME, passwordHash]
  );

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    try {
      await pool.execute('DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME]);
      await pool.execute('DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME]);
      await pool.execute('DELETE FROM useraccount WHERE username IN (?, ?)', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME]);
      await pool.execute('DELETE FROM staff WHERE staff_number IN (?, ?)', [TEST_ADMIN_STAFF_NUM, TEST_OFFICER_STAFF_NUM]);
    } catch (e) { /* cleanup best-effort */ }
    const { sessionStore } = require('../src/config/session');
    if (sessionStore && sessionStore.close) {
      sessionStore.close();
    }
    await pool.end();
    setTimeout(() => process.exit(0), 100);
  });

  let adminTotpSecret = null;
  let adminRecoveryCodes = [];

  await t.test('1. System Admin First Login (PENDING_MFA_SETUP)', async () => {
    const loginRes = await client.post('/api/auth/login', {
      username: TEST_ADMIN_USERNAME,
      password: TEST_ADMIN_PASSWORD
    });

    assert.strictEqual(loginRes.status, 200, 'Login password should be accepted');
    assert.strictEqual(loginRes.data.require2FA, true, '2FA challenge must be required');
    assert.strictEqual(loginRes.data.pendingMfaSetup, true, 'Initial admin must be flagged for MFA setup');
  });

  await t.test('2. System Admin QR Code & Secret Enrollment', async () => {
    const setupRes = await client.post('/api/auth/mfa/setup');
    assert.strictEqual(setupRes.status, 200, 'MFA setup must be authorized');
    assert.ok(setupRes.data.data.secret, 'Must provide manual TOTP secret');
    assert.ok(setupRes.data.data.qrCodeUrl.startsWith('data:image/png;base64,'), 'Must provide base64 QR code image');

    adminTotpSecret = setupRes.data.data.secret;
  });

  await t.test('3. System Admin MFA Setup Verification & Account Activation', async () => {
    const validCode = getTotpCode(adminTotpSecret);

    const verifySetupRes = await client.post('/api/auth/mfa/verify-setup', {
      code: validCode
    });

    assert.strictEqual(verifySetupRes.status, 200, 'MFA setup code must be verified');
    assert.ok(Array.isArray(verifySetupRes.data.recoveryCodes), 'Must return recovery codes');
    assert.strictEqual(verifySetupRes.data.recoveryCodes.length, 8, 'Must return 8 recovery codes');

    adminRecoveryCodes = verifySetupRes.data.recoveryCodes;

    // Verify DB state
    const [rows] = await pool.query(
      'SELECT account_status, two_factor_enabled FROM useraccount WHERE username = ?',
      [TEST_ADMIN_USERNAME]
    );
    assert.strictEqual(rows[0].account_status, 'ACTIVE', 'Admin account status in MySQL must now be ACTIVE');
    assert.strictEqual(rows[0].two_factor_enabled, 1, 'two_factor_enabled in MySQL must now be 1');
  });

  await t.test('4. System Admin Second Login (ACTIVE with 2FA) - NO QR CODE', async () => {
    // Fresh client session
    client = new TestClient(`http://127.0.0.1:${port}`);

    const loginRes = await client.post('/api/auth/login', {
      username: TEST_ADMIN_USERNAME,
      password: TEST_ADMIN_PASSWORD
    });

    assert.strictEqual(loginRes.status, 200, 'Password accepted');
    assert.strictEqual(loginRes.data.require2FA, true, '2FA challenge required');
    assert.strictEqual(loginRes.data.pendingMfaSetup, false, 'QR Code MUST NOT be shown on normal login');

    // Attempting to hit /api/auth/mfa/setup directly MUST BE REJECTED
    const blockedSetup = await client.post('/api/auth/mfa/setup');
    assert.strictEqual(blockedSetup.status, 403, 'Unauthorized MFA setup request must be rejected with 403');
  });

  await t.test('5. System Admin Enters 6-Digit Google Authenticator Code and Authenticates', async () => {
    const validCode = getTotpCode(adminTotpSecret);

    const verifyRes = await client.post('/api/auth/mfa/verify', {
      code: validCode,
      isRecoveryCode: false
    });

    assert.strictEqual(verifyRes.status, 200, 'TOTP verification must succeed');
    assert.strictEqual(verifyRes.data.dashboardRoute, '/admin/dashboard', 'System Admin routed to /admin/dashboard');

    // Verify authenticated session access to /api/auth/me
    const meRes = await client.get('/api/auth/me');
    assert.strictEqual(meRes.status, 200, 'Session authenticated');
    assert.strictEqual(meRes.data.data.username, TEST_ADMIN_USERNAME);
    assert.strictEqual(meRes.data.data.role, 'SYSTEM_ADMIN');
  });

  await t.test('6. TOTP Replay Attack Protection Rejection', async () => {
    // Replay attempt with same timestep should fail
    const replayClient = new TestClient(`http://127.0.0.1:${port}`);
    await replayClient.post('/api/auth/login', {
      username: TEST_ADMIN_USERNAME,
      password: TEST_ADMIN_PASSWORD
    });

    const validCode = getTotpCode(adminTotpSecret);

    // The timestep was already consumed in step 5
    const replayRes = await replayClient.post('/api/auth/mfa/verify', {
      code: validCode,
      isRecoveryCode: false
    });

    assert.strictEqual(replayRes.status, 401, 'Replay of accepted TOTP code in same timestep must be rejected');
  });

  let staffActivationToken = null;
  let staffId = null;
  let staffUserId = null;

  await t.test('7. Admin Creates New Staff & User Account (Activation Flow)', async () => {
    // Clean up
    await pool.execute('DELETE FROM useraccount WHERE username = ?', [TEST_OFFICER_USERNAME]);
    await pool.execute('DELETE FROM staff WHERE staff_number = ?', [TEST_OFFICER_STAFF_NUM]);

    const { generateCustomId } = require('../src/services/idGeneratorService');
    staffId = await generateCustomId('staff', pool);
    await pool.execute(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, phone, email, date_joined, status, prison_id)
       VALUES (?, ?, 'E2E Test Officer', '199512345678', '1995-06-20', 'MALE', 'Prison Officer', 'Security', '0712345678', 'officer.test@jail.gov.lk', '2024-01-01', 'ACTIVE', 'PRN001')`,
      [staffId, TEST_OFFICER_STAFF_NUM]
    );

    // Admin creates account for staff member (client is currently authenticated from step 5)
    const createAccRes = await client.post('/api/useraccounts', {
      staffId,
      username: TEST_OFFICER_USERNAME,
      role: 'PRISON_OFFICER'
    });

    assert.strictEqual(createAccRes.status, 201, 'User account provisioned');
    assert.strictEqual(createAccRes.data.data.accountStatus, 'PENDING_ACTIVATION');
    staffUserId = createAccRes.data.data.userId;

    // Verify token generated in account_activation_tokens
    const [tokenRows] = await pool.query(
      'SELECT token_hash FROM account_activation_tokens WHERE user_id = ? AND is_used = 0',
      [staffUserId]
    );
    assert.strictEqual(tokenRows.length, 1, 'Activation token must be stored');

    // Retrieve raw token from email_outbox body_html
    const [emailRows] = await pool.query(
      "SELECT body_html FROM email_outbox WHERE recipient = 'officer.test@jail.gov.lk' ORDER BY id DESC LIMIT 1"
    );
    assert.strictEqual(emailRows.length, 1, 'Activation email must be queued in outbox');
    const match = emailRows[0].body_html.match(/token=([a-f0-9]+)/);
    assert.ok(match, 'Activation URL with raw token must be present in email');
    staffActivationToken = match[1];
  });

  await t.test('8. Staff Tries to Login BEFORE Activation (Blocked with 403)', async () => {
    const unactivatedClient = new TestClient(`http://127.0.0.1:${port}`);
    const res = await unactivatedClient.post('/api/auth/login', {
      username: TEST_OFFICER_USERNAME,
      password: 'SomeRandomPassword123#'
    });

    assert.strictEqual(res.status, 403, 'Login before activation must return 403');
    assert.match(res.data.error, /pending activation/i, 'Error must indicate pending activation');
  });

  let staffTotpSecret = null;
  let staffClient = null;

  await t.test('9. Staff Creates Password via Activation Token', async () => {
    staffClient = new TestClient(`http://127.0.0.1:${port}`);
    const activateRes = await staffClient.post('/api/auth/activate', {
      token: staffActivationToken,
      password: 'Password@2026',
      confirmPassword: 'Password@2026'
    });

    assert.strictEqual(activateRes.status, 200, 'Password creation must succeed');
    assert.strictEqual(activateRes.data.nextStep, '/setup-2fa', 'Must direct staff to /setup-2fa');

    // Verify token marked is_used = 1 in MySQL
    const [tokenRows] = await pool.query(
      'SELECT is_used FROM account_activation_tokens WHERE user_id = ?',
      [staffUserId]
    );
    assert.strictEqual(tokenRows[0].is_used, 1, 'Token must be consumed atomically');

    // Verify account_status in MySQL is now PENDING_MFA_SETUP
    const [userRows] = await pool.query(
      'SELECT account_status, two_factor_enabled FROM useraccount WHERE user_id = ?',
      [staffUserId]
    );
    assert.strictEqual(userRows[0].account_status, 'PENDING_MFA_SETUP');
    assert.strictEqual(userRows[0].two_factor_enabled, 0);
  });

  await t.test('10. Staff Scans QR Code and Verifies First TOTP Code', async () => {
    const setupRes = await staffClient.post('/api/auth/mfa/setup');
    assert.strictEqual(setupRes.status, 200, 'MFA setup allowed for staff member');
    assert.ok(setupRes.data.data.secret, 'Staff TOTP secret provided');
    staffTotpSecret = setupRes.data.data.secret;

    const validCode = getTotpCode(staffTotpSecret);

    const verifySetupRes = await staffClient.post('/api/auth/mfa/verify-setup', {
      code: validCode
    });

    assert.strictEqual(verifySetupRes.status, 200, 'Staff MFA setup verified');
    assert.ok(Array.isArray(verifySetupRes.data.recoveryCodes), 'Recovery codes issued to staff');

    // Verify MySQL state
    const [userRows] = await pool.query(
      'SELECT account_status, two_factor_enabled FROM useraccount WHERE user_id = ?',
      [staffUserId]
    );
    assert.strictEqual(userRows[0].account_status, 'ACTIVE', 'Staff account status now ACTIVE');
    assert.strictEqual(userRows[0].two_factor_enabled, 1, 'two_factor_enabled now 1');
  });

  await t.test('11. Future Staff Login Requires Current Google Authenticator Code', async () => {
    const futureClient = new TestClient(`http://127.0.0.1:${port}`);

    // Step 1: Username & Password
    const loginRes = await futureClient.post('/api/auth/login', {
      username: TEST_OFFICER_USERNAME,
      password: 'Password@2026'
    });

    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.require2FA, true);
    assert.strictEqual(loginRes.data.pendingMfaSetup, false, 'No QR code for active staff member');

    // Invalid code fails
    const invalidRes = await futureClient.post('/api/auth/mfa/verify', {
      code: '999999',
      isRecoveryCode: false
    });
    assert.strictEqual(invalidRes.status, 401, 'Invalid TOTP code rejected');

    // Valid code succeeds
    const validCode = getTotpCode(staffTotpSecret);

    const verifyRes = await futureClient.post('/api/auth/mfa/verify', {
      code: validCode,
      isRecoveryCode: false
    });

    assert.strictEqual(verifyRes.status, 200, 'Valid code signs in');
    assert.strictEqual(verifyRes.data.dashboardRoute, '/officer/dashboard', 'Officer routed to /officer/dashboard');
  });
});
