'use strict';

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
const { encryptSecret } = require('../src/utils/cryptoUtils');

function getTotpCode(secret) {
  if (typeof otplib.generateSync === 'function') {
    return otplib.generateSync({ secret });
  }
  return otplib.authenticator.generate(secret);
}

function getTotpSecret() {
  if (typeof otplib.generateSecret === 'function') {
    return otplib.generateSecret();
  }
  if (typeof otplib.authenticator?.generateSecret === 'function') {
    return otplib.authenticator.generateSecret();
  }
  return 'JBSWY3DPEHPK3PXP';
}

// Test User Credentials
const ADMIN_USER = {
  username: 'dual_admin_test',
  staffNumber: 'ADM-DUAL-001',
  NIC: '198111223344',
  email: 'admin.dual@prisons.gov.lk',
  password: 'AdminPassword#2026',
  role: 'SYSTEM_ADMIN'
};

const PRISON_OFFICER_USER = {
  username: 'dual_po_test',
  staffNumber: 'PO-DUAL-002',
  NIC: '198822334455',
  email: 'officer.dual@prisons.gov.lk',
  password: 'OfficerPassword#2026',
  role: 'PRISON_OFFICER'
};

const MEDICAL_OFFICER_USER = {
  username: 'dual_med_test',
  staffNumber: 'MED-DUAL-003',
  NIC: '198933445566',
  email: 'medical.dual@prisons.gov.lk',
  password: 'MedicalPassword#2026',
  role: 'MEDICAL_OFFICER'
};

class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = [];
    this.csrfToken = null;
  }

  async getCsrf() {
    const res = await this.request('GET', '/api/auth/csrf');
    if (res.data?.csrfToken) {
      this.csrfToken = res.data.csrfToken;
    }
    return res;
  }

  async get(urlPath) {
    return this.request('GET', urlPath);
  }

  async post(urlPath, body) {
    if (!this.csrfToken) await this.getCsrf();
    return this.request('POST', urlPath, body);
  }

  async request(method, reqPath, body = null, customHeaders = {}) {
    const url = new URL(reqPath, this.baseUrl);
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
}

test('JMS Dual Login System Integration Test Suite', async (t) => {
  let server;
  let baseUrl;
  let adminTotpSecret;
  let poTotpSecret;
  let medTotpSecret;

  const testStaffNumbers = [ADMIN_USER.staffNumber, PRISON_OFFICER_USER.staffNumber, MEDICAL_OFFICER_USER.staffNumber];

  const cleanupTestData = async () => {
    try {
      const [staffRows] = await pool.query(
        `SELECT staff_id FROM staff WHERE staff_number IN (?, ?, ?)`,
        testStaffNumbers
      );
      const staffIds = staffRows.map(r => r.staff_id);
      if (staffIds.length > 0) {
        const placeholders = staffIds.map(() => '?').join(',');
        await pool.query(`DELETE FROM audit_logs WHERE user_id IN (SELECT user_id FROM useraccount WHERE staff_id IN (${placeholders}))`, staffIds);
        await pool.query(`DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE staff_id IN (${placeholders}))`, staffIds);
        await pool.query(`DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE staff_id IN (${placeholders}))`, staffIds);
        await pool.query(`DELETE FROM useraccount WHERE staff_id IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM staff WHERE staff_id IN (${placeholders})`, staffIds);
      }
    } catch (err) {
      console.error('Error during cleanup:', err.message);
    }
  };

  try {
    await cleanupTestData();

    // Start test HTTP server
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    // Helper to seed a test user with TOTP 2FA enabled
    async function seedUser(userData) {
      const { generateCustomId } = require('../src/services/idGeneratorService');
      const passwordHash = await argon2.hash(userData.password, ARGON2_CONFIG);
      const rawSecret = getTotpSecret();
      const encryptedSecret = encryptSecret(rawSecret);

      const staffId = await generateCustomId('staff', pool);
      await pool.query(
        `INSERT INTO staff (staff_id, staff_number, full_name, NIC, gender, date_of_birth, designation, department, phone, email, date_joined, status, prison_id)
         VALUES (?, ?, ?, ?, 'MALE', '1985-05-15', ?, 'Operations', '0771234567', ?, CURDATE(), 'ACTIVE', 'PRN001')`,
        [staffId, userData.staffNumber, `${userData.username} Full`, userData.NIC, userData.role, userData.email]
      );

      const userId = await generateCustomId('useraccount', pool);
      await pool.query(
        `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, two_factor_secret_encrypted, account_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, 'ACTIVE', NOW(), NOW())`,
        [userId, staffId, userData.username, passwordHash, userData.role, encryptedSecret]
      );

      return {
        staffId,
        userId,
        rawSecret
      };
    }

    const adminSeed = await seedUser(ADMIN_USER);
    adminTotpSecret = adminSeed.rawSecret;

    const poSeed = await seedUser(PRISON_OFFICER_USER);
    poTotpSecret = poSeed.rawSecret;

    const medSeed = await seedUser(MEDICAL_OFFICER_USER);
    medTotpSecret = medSeed.rawSecret;

    await t.test('1. GET /api/auth/designations returns available staff designations', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.get('/api/auth/designations');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.ok(Array.isArray(res.data.data));
      const values = res.data.data.map(d => d.value);
      assert.ok(values.includes('PRISON_OFFICER'));
      assert.ok(values.includes('MEDICAL_OFFICER'));
      assert.ok(values.includes('LEGAL_OFFICER'));
      assert.ok(values.includes('REHABILITATION_OFFICER'));
      assert.ok(!values.includes('SYSTEM_ADMIN'), 'SYSTEM_ADMIN should not be in staff designations');
    });

    await t.test('2. System Administrator Login via Admin Portal (portalType: ADMIN) - Success', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.post('/api/auth/login', {
        username: ADMIN_USER.username,
        password: ADMIN_USER.password,
        portalType: 'ADMIN'
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.require2FA, true);
      assert.strictEqual(res.data.user.role, 'SYSTEM_ADMIN');

      // Verify MFA
      const totpCode = getTotpCode(adminTotpSecret);
      const mfaRes = await client.post('/api/auth/mfa/verify', {
        code: totpCode,
        isRecoveryCode: false
      });

      assert.strictEqual(mfaRes.status, 200);
      assert.strictEqual(mfaRes.data.success, true);
      assert.strictEqual(mfaRes.data.dashboardRoute, '/admin/dashboard');
      assert.strictEqual(mfaRes.data.user.role, 'SYSTEM_ADMIN');
    });

    await t.test('3. System Administrator Login with Email via Admin Portal - Success', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.post('/api/auth/login', {
        username: ADMIN_USER.email,
        password: ADMIN_USER.password,
        portalType: 'ADMIN'
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.require2FA, true);
      assert.strictEqual(res.data.user.username, ADMIN_USER.username);
    });

    await t.test('4. Staff Member Attempting Login via Admin Portal - Rejected with 403', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.post('/api/auth/login', {
        username: PRISON_OFFICER_USER.username,
        password: PRISON_OFFICER_USER.password,
        portalType: 'ADMIN'
      });

      assert.strictEqual(res.status, 403);
      assert.ok((res.data.error || res.data.message || '').includes('restricted to authorized System Administrators'));
    });

    await t.test('5. System Administrator Attempting Login via Staff Portal - Rejected with 403', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.post('/api/auth/login', {
        username: ADMIN_USER.username,
        password: ADMIN_USER.password,
        portalType: 'STAFF',
        designation: 'PRISON_OFFICER'
      });

      assert.strictEqual(res.status, 403);
      assert.ok((res.data.error || res.data.message || '').includes('System Administrators must use the System Administrator Login portal'));
    });

    await t.test('6. Prison Officer Login via Staff Portal with Correct Designation - Success', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.post('/api/auth/login', {
        username: PRISON_OFFICER_USER.username,
        password: PRISON_OFFICER_USER.password,
        portalType: 'STAFF',
        designation: 'PRISON_OFFICER'
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.require2FA, true);
      assert.strictEqual(res.data.user.role, 'PRISON_OFFICER');

      // Verify MFA and redirection
      const totpCode = getTotpCode(poTotpSecret);
      const mfaRes = await client.post('/api/auth/mfa/verify', {
        code: totpCode,
        isRecoveryCode: false
      });

      assert.strictEqual(mfaRes.status, 200);
      assert.strictEqual(mfaRes.data.dashboardRoute, '/officer/dashboard');
      assert.strictEqual(mfaRes.data.user.role, 'PRISON_OFFICER');
    });

    await t.test('7. Staff Login with Mismatched Designation - Rejected with 403', async () => {
      const client = new TestClient(baseUrl);
      // Prison Officer selects MEDICAL_OFFICER in dropdown
      const res = await client.post('/api/auth/login', {
        username: PRISON_OFFICER_USER.username,
        password: PRISON_OFFICER_USER.password,
        portalType: 'STAFF',
        designation: 'MEDICAL_OFFICER'
      });

      assert.strictEqual(res.status, 403);
      assert.ok((res.data.error || res.data.message || '').includes('Selected designation does not match your assigned staff profile'));
    });

    await t.test('8. Medical Officer Login via Staff Portal with Email - Success', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.post('/api/auth/login', {
        username: MEDICAL_OFFICER_USER.email,
        password: MEDICAL_OFFICER_USER.password,
        portalType: 'STAFF',
        designation: 'MEDICAL_OFFICER'
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.require2FA, true);
      assert.strictEqual(res.data.user.role, 'MEDICAL_OFFICER');

      // Verify MFA and redirection
      const totpCode = getTotpCode(medTotpSecret);
      const mfaRes = await client.post('/api/auth/mfa/verify', {
        code: totpCode,
        isRecoveryCode: false
      });

      assert.strictEqual(mfaRes.status, 200);
      assert.strictEqual(mfaRes.data.dashboardRoute, '/medical/dashboard');
      assert.strictEqual(mfaRes.data.user.role, 'MEDICAL_OFFICER');
    });

    await t.test('9. Invalid Credentials & Security Checks', async () => {
      const client = new TestClient(baseUrl);

      // Wrong password
      const badPassRes = await client.post('/api/auth/login', {
        username: ADMIN_USER.username,
        password: 'WrongPassword#999',
        portalType: 'ADMIN'
      });
      assert.strictEqual(badPassRes.status, 401);

      // Unknown user
      const badUserRes = await client.post('/api/auth/login', {
        username: 'non_existent_officer_user',
        password: 'SomePassword#123',
        portalType: 'STAFF',
        designation: 'PRISON_OFFICER'
      });
      assert.strictEqual(badUserRes.status, 401);
    });

    await t.test('10. Backward Compatibility: Generic /api/auth/login without portalType still succeeds', async () => {
      const client = new TestClient(baseUrl);
      const res = await client.post('/api/auth/login', {
        username: PRISON_OFFICER_USER.username,
        password: PRISON_OFFICER_USER.password
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.require2FA, true);
      assert.strictEqual(res.data.user.role, 'PRISON_OFFICER');
    });

  } catch (fatalErr) {
    console.error('FATAL TEST ERROR:', fatalErr);
    throw fatalErr;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await cleanupTestData();
    await pool.end();
  }
});
