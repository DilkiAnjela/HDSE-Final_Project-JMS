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

const TEST_ADMIN_USERNAME = 'test_adm_officer_e2e';
const TEST_ADMIN_NIC = '198499988866';
const TEST_ADMIN_STAFF_NUM = 'ADM-OFF-001';

const TEST_OFFICER_USERNAME = 'officer_test_po';
const TEST_OFFICER_STAFF_NUM = 'PO-TEST-99';
const TEST_OFFICER_NIC = '199288877744';
const TEST_OFFICER_EMAIL = 'prison.officer.test@jail.gov.lk';
const TEST_OFFICER_PASSWORD = 'PrisonOfficer#2026';

const TEST_LEGAL_USERNAME = 'legal_test_po';
const TEST_LEGAL_STAFF_NUM = 'LEG-PO-99';
const TEST_LEGAL_NIC = '199177766633';

class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = [];
    this.csrfToken = null;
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

    return { status: res.status, headers: res.headers, data };
  }

  async get(reqPath, headers = {}) {
    return this.request('GET', reqPath, null, headers);
  }

  async post(reqPath, body = null, headers = {}) {
    if (!this.csrfToken) {
      await this.get('/api/auth/csrf');
    }
    return this.request('POST', reqPath, body, headers);
  }

  async patch(reqPath, body = null, headers = {}) {
    if (!this.csrfToken) {
      await this.get('/api/auth/csrf');
    }
    return this.request('PATCH', reqPath, body, headers);
  }
}

test('Prison Officer Module - End-to-End Workflow & Security Tests', async (t) => {
  let server;
  let port;
  let officerClient;
  let legalClient;
  let officerStaffId = null;
  let officerUserId = null;
  let officerActivationToken = null;
  let officerTotpSecret = null;
  let createdInmateId = null;
  let createdTaskId = null;

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      port = server.address().port;
      officerClient = new TestClient(`http://127.0.0.1:${port}`);
      legalClient = new TestClient(`http://127.0.0.1:${port}`);
      resolve();
    });
  });

  // Pre-test cleanup
  await pool.execute('DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME, TEST_LEGAL_USERNAME]);
  await pool.execute('DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME, TEST_LEGAL_USERNAME]);
  await pool.execute('DELETE FROM useraccount WHERE username IN (?, ?, ?)', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME, TEST_LEGAL_USERNAME]);
  await pool.execute('DELETE FROM staff WHERE staff_number IN (?, ?, ?) OR NIC IN (?, ?, ?)', [TEST_ADMIN_STAFF_NUM, TEST_OFFICER_STAFF_NUM, TEST_LEGAL_STAFF_NUM, TEST_ADMIN_NIC, TEST_OFFICER_NIC, TEST_LEGAL_NIC]);

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    try {
      if (createdInmateId) {
        await pool.execute('DELETE FROM admission WHERE inmate_id = ?', [createdInmateId]);
        await pool.execute('DELETE FROM incident WHERE inmate_id = ?', [createdInmateId]);
        await pool.execute('DELETE FROM cell_assignment WHERE inmate_id = ?', [createdInmateId]);
        await pool.execute('DELETE FROM visit WHERE inmate_id = ?', [createdInmateId]);
        await pool.execute('DELETE FROM prison_transfer WHERE inmate_id = ?', [createdInmateId]);
        await pool.execute('DELETE FROM inmate WHERE inmate_id = ?', [createdInmateId]);
      }
      await pool.execute('DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME, TEST_LEGAL_USERNAME]);
      await pool.execute('DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?, ?))', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME, TEST_LEGAL_USERNAME]);
      await pool.execute('DELETE FROM useraccount WHERE username IN (?, ?, ?)', [TEST_ADMIN_USERNAME, TEST_OFFICER_USERNAME, TEST_LEGAL_USERNAME]);
      await pool.execute('DELETE FROM staff WHERE staff_number IN (?, ?, ?) OR NIC IN (?, ?, ?)', [TEST_ADMIN_STAFF_NUM, TEST_OFFICER_STAFF_NUM, TEST_LEGAL_STAFF_NUM, TEST_ADMIN_NIC, TEST_OFFICER_NIC, TEST_LEGAL_NIC]);
    } catch (e) { /* ignore */ }
    const { sessionStore } = require('../src/config/session');
    if (sessionStore && sessionStore.close) {
      sessionStore.close();
    }
    await pool.end();
  });

  await t.test('1. System Admin Provisions Prison Officer Account', async () => {
    const { generateCustomId } = require('../src/services/idGeneratorService');
    officerStaffId = await generateCustomId('staff', pool);
    await pool.execute(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, ?, 'Sergeant Sunil Rathnayake', ?, '1987-05-15', 'MALE', 'Prison Officer', 'Security & Custody', 'PRN001', '0771234567', ?, '2024-01-10', 'ACTIVE')`,
      [officerStaffId, TEST_OFFICER_STAFF_NUM, TEST_OFFICER_NIC, TEST_OFFICER_EMAIL]
    );

    officerUserId = await generateCustomId('useraccount', pool);
    await pool.execute(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
       VALUES (?, ?, ?, NULL, 'PRISON_OFFICER', 0, 'PENDING_ACTIVATION', NOW(), NOW())`,
      [officerUserId, officerStaffId, TEST_OFFICER_USERNAME]
    );

    const { createSecureToken } = require('../src/utils/tokenUtils');
    const { rawToken, tokenHash } = createSecureToken();
    officerActivationToken = rawToken;

    const actId = await generateCustomId('account_activation_tokens', pool);
    await pool.execute(
      `INSERT INTO account_activation_tokens (token_id, user_id, token_hash, expires_at, is_used, created_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), 0, NOW())`,
      [actId, officerUserId, tokenHash]
    );

    assert.ok(officerUserId, 'Officer account created');
    assert.ok(officerActivationToken, 'Activation token generated');
  });

  await t.test('2. Prison Officer Activates Account & Sets Password', async () => {
    officerClient = new TestClient(`http://127.0.0.1:${port}`);
    const activateRes = await officerClient.post('/api/auth/activate', {
      token: officerActivationToken,
      password: TEST_OFFICER_PASSWORD,
      confirmPassword: TEST_OFFICER_PASSWORD
    });

    assert.strictEqual(activateRes.status, 200);
    assert.strictEqual(activateRes.data.nextStep, '/setup-2fa');
  });

  await t.test('3. Prison Officer Enrolls in Google Authenticator (TOTP Setup)', async () => {
    const setupRes = await officerClient.post('/api/auth/mfa/setup');
    assert.strictEqual(setupRes.status, 200);
    assert.ok(setupRes.data.data.secret);
    officerTotpSecret = setupRes.data.data.secret;

    const validTotp = getTotpCode(officerTotpSecret);
    const verifyRes = await officerClient.post('/api/auth/mfa/verify-setup', {
      code: validTotp
    });

    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.data.user.accountStatus, 'ACTIVE');
    assert.strictEqual(verifyRes.data.user.role, 'PRISON_OFFICER');
  });

  await t.test('4. Full Login Workflow with 2FA Challenge & Session Redirection', async () => {
    officerClient = new TestClient(`http://127.0.0.1:${port}`);
    const loginRes = await officerClient.post('/api/auth/login', {
      username: TEST_OFFICER_USERNAME,
      password: TEST_OFFICER_PASSWORD
    });

    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.require2FA, true);
    assert.strictEqual(loginRes.data.pendingMfaSetup, false);

    const totpCode = getTotpCode(officerTotpSecret);
    const verifyRes = await officerClient.post('/api/auth/mfa/verify', {
      code: totpCode,
      isRecoveryCode: false
    });

    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.data.user.role, 'PRISON_OFFICER');
    assert.strictEqual(verifyRes.data.dashboardRoute, '/officer/dashboard');
  });

  await t.test('5. GET /api/officer/overview returns operational shift data & summary', async () => {
    const res = await officerClient.get('/api/officer/overview');
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.success);
    assert.ok(res.data.data.institution);
    assert.strictEqual(res.data.data.institution.prison_name, 'Welikada Maximum Security Prison');
    assert.ok(res.data.data.currentShift);
    assert.ok(Array.isArray(res.data.data.recentAdmissions));
    assert.ok(Array.isArray(res.data.data.recentIncidents));
    assert.ok(Array.isArray(res.data.data.pendingTransfers));
  });

  await t.test('6. GET /api/officer/statistics returns all 8 required KPI metrics', async () => {
    const res = await officerClient.get('/api/officer/statistics');
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.success);
    const s = res.data.data;
    assert.strictEqual(typeof s.totalPrisoners, 'number');
    assert.strictEqual(typeof s.newAdmissionsToday, 'number');
    assert.strictEqual(typeof s.releasesToday, 'number');
    assert.strictEqual(typeof s.availableCells, 'number');
    assert.strictEqual(typeof s.availableCapacity, 'number');
    assert.strictEqual(typeof s.totalCells, 'number');
    assert.strictEqual(typeof s.pendingTransfers, 'number');
    assert.strictEqual(typeof s.todayVisitors, 'number');
    assert.strictEqual(typeof s.activeIncidents, 'number');
    assert.strictEqual(typeof s.pendingTasks, 'number');
  });

  await t.test('7. GET /api/officer/prisoners supports search and filtering', async () => {
    const res = await officerClient.get('/api/officer/prisoners?page=1&limit=10');
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.success);
    assert.ok(Array.isArray(res.data.data));
    assert.ok(res.data.pagination);
  });

  await t.test('8. POST /api/officer/prisoners registers a new inmate admission', async () => {
    const cellsRes = await officerClient.get('/api/officer/cells');
    assert.strictEqual(cellsRes.status, 200);
    const availableCell = (cellsRes.data.data || []).find(
      c => c.status === 'AVAILABLE' && Number(c.currentOccupants || 0) < Number(c.capacity || 0)
    );
    const inmateNum = `INM-TEST-${Date.now().toString().slice(-5)}`;
    const res = await officerClient.post('/api/officer/prisoners', {
      inmate_number: inmateNum,
      first_name: 'Test',
      last_name: 'Prisoner',
      date_of_birth: '1995-04-12',
      gender: 'MALE',
      national_id: '199504128899',
      security_level: 'MEDIUM',
      cell_id: availableCell ? availableCell.cell_id : null,
      admission_date: new Date().toISOString().slice(0, 10),
      reason_for_detention: 'Court Remand Order #8821'
    });

    assert.strictEqual(res.status, 201);
    assert.ok(res.data.success);
    assert.ok(res.data.data.inmateId);
    createdInmateId = res.data.data.inmateId;
  });

  await t.test('9. GET /api/officer/prisoners/:id returns custodial dossier', async () => {
    assert.ok(createdInmateId);
    const res = await officerClient.get(`/api/officer/prisoners/${createdInmateId}`);
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.success);
    assert.strictEqual(res.data.data.inmate_id, createdInmateId);
    assert.ok(Array.isArray(res.data.data.admissions));
  });

  await t.test('10. GET & POST /api/officer/roll-call records attendance verification', async () => {
    const getRes = await officerClient.get('/api/officer/roll-call');
    assert.strictEqual(getRes.status, 200);
    assert.ok(getRes.data.success);
    assert.ok(Array.isArray(getRes.data.data.records));
    assert.ok(getRes.data.data.summary);

    const postRes = await officerClient.post('/api/officer/roll-call', {
      records: [
        { inmate_id: createdInmateId, attendance_status: 'PRESENT', remarks: 'Verified in Cell A-101' }
      ]
    });
    assert.strictEqual(postRes.status, 200);
    assert.ok(postRes.data.success);
  });

  await t.test('11. GET /api/officer/cells returns cell inventory & capacity metrics', async () => {
    const res = await officerClient.get('/api/officer/cells');
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.success);
    assert.ok(Array.isArray(res.data.data));
  });

  await t.test('12. POST /api/officer/incidents logs custodial disciplinary incident', async () => {
    const res = await officerClient.post('/api/officer/incidents', {
      inmate_id: createdInmateId,
      incident_type: 'CONTRABAND',
      severity: 'MEDIUM',
      location: 'Block A, Cell A-101',
      description: 'Unauthorized mobile phone device detected during evening perimeter sweep.',
      action_taken: 'Item confiscated into secure evidence locker. Solitary confinement pending disciplinary hearing.'
    });

    assert.strictEqual(res.status, 201);
    assert.ok(res.data.success);
    assert.ok(res.data.data.incidentId);
  });

  await t.test('13. POST & GET /api/officer/visitors registers visit pass', async () => {
    const postRes = await officerClient.post('/api/officer/visitors', {
      inmate_id: createdInmateId,
      full_name: 'Kumara Perera',
      identification_number: '197512345678',
      relationship_to_inmate: 'Brother',
      phone: '0712345678',
      visit_type: 'Family Visit'
    });

    assert.strictEqual(postRes.status, 201);
    assert.ok(postRes.data.success);

    const getRes = await officerClient.get('/api/officer/visitors');
    assert.strictEqual(getRes.status, 200);
    assert.ok(getRes.data.success);
    assert.ok(Array.isArray(getRes.data.data));
  });

  await t.test('14. POST & GET /api/officer/transfers manages inter-prison transfer requests', async () => {
    const postRes = await officerClient.post('/api/officer/transfers', {
      inmate_id: createdInmateId,
      to_prison_id: 'PRN002',
      transfer_reason: 'Medical treatment referral at specialized facility',
      remarks: 'Armed escort unit #4'
    });

    assert.strictEqual(postRes.status, 201);
    assert.ok(postRes.data.success);

    const getRes = await officerClient.get('/api/officer/transfers');
    assert.strictEqual(getRes.status, 200);
    assert.ok(getRes.data.success);
    assert.ok(Array.isArray(getRes.data.data));
  });

  await t.test('15. GET & PATCH /api/officer/tasks returns safely', async () => {
    const getRes = await officerClient.get('/api/officer/tasks');
    assert.strictEqual(getRes.status, 200);
    assert.ok(getRes.data.success);
    assert.ok(Array.isArray(getRes.data.data));

    const patchRes = await officerClient.patch('/api/officer/tasks/1', {
      status: 'COMPLETED'
    });
    assert.strictEqual(patchRes.status, 200);
    assert.ok(patchRes.data.success);
  });

  await t.test('16. GET /api/officer/rehabilitation & GET /api/officer/reports', async () => {
    const rehabRes = await officerClient.get('/api/officer/rehabilitation');
    assert.strictEqual(rehabRes.status, 200);
    assert.ok(rehabRes.data.success);
    assert.ok(Array.isArray(rehabRes.data.data.programs));

    const repRes = await officerClient.get('/api/officer/reports?reportType=CELL_CAPACITY');
    assert.strictEqual(repRes.status, 200);
    assert.ok(repRes.data.success);
    assert.strictEqual(repRes.data.data.reportType, 'CELL_CAPACITY');
  });

  await t.test('17. RBAC & Security Boundaries', async () => {
    // 17.1 Unauthenticated access
    const unauthClient = new TestClient(`http://127.0.0.1:${port}`);
    const unauthRes = await unauthClient.get('/api/officer/overview');
    assert.strictEqual(unauthRes.status, 401);

    // 17.2 Legal Officer trying to access Prison Officer route
    const { generateCustomId } = require('../src/services/idGeneratorService');
    const legalPassHash = await argon2.hash('Legal@Test2026!', ARGON2_CONFIG);
    const legStaffId = await generateCustomId('staff', pool);
    await pool.execute(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, ?, 'Legal RBAC Tester', ?, '1990-01-01', 'FEMALE', 'Legal Officer', 'Legal Affairs', 'PRN001', '0779998888', 'leg.rbac@jail.gov.lk', '2024-01-01', 'ACTIVE')`,
      [legStaffId, TEST_LEGAL_STAFF_NUM, TEST_LEGAL_NIC]
    );

    const { generateTotpSetup } = require('../src/services/twoFactorService');
    const { secret: dummySecret, encryptedSecret: encSecret } = await generateTotpSetup(TEST_LEGAL_USERNAME);

    const legUserId = await generateCustomId('useraccount', pool);
    await pool.execute(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, two_factor_secret_encrypted, account_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'LEGAL_OFFICER', 1, ?, 'ACTIVE', NOW(), NOW())`,
      [legUserId, legStaffId, TEST_LEGAL_USERNAME, legalPassHash, encSecret]
    );

    const logRes = await legalClient.post('/api/auth/login', {
      username: TEST_LEGAL_USERNAME,
      password: 'Legal@Test2026!'
    });

    const legTotp = getTotpCode(dummySecret);
    const verRes = await legalClient.post('/api/auth/mfa/verify', { code: legTotp, isRecoveryCode: false });
    if (verRes.status !== 200) {
      console.log('LEGAL LOGIN FAIL:', logRes.status, logRes.data, verRes.status, verRes.data);
    }

    const forbiddenOfficerRes = await legalClient.get('/api/officer/overview');
    const forbiddenLegalRes = await officerClient.get('/api/legal/overview');
    const forbiddenAdminRes = await officerClient.get('/api/staff');

    console.log('RBAC STATUSES:', {
      legalAccessOfficer: forbiddenOfficerRes.status,
      officerAccessLegal: forbiddenLegalRes.status,
      officerAccessAdmin: forbiddenAdminRes.status
    });

    assert.strictEqual(forbiddenOfficerRes.status, 403, 'Legal Officer cannot access Prison Officer endpoints');
    assert.strictEqual(forbiddenLegalRes.status, 403, 'Prison Officer cannot access Legal Officer endpoints');
    assert.strictEqual(forbiddenAdminRes.status, 403, 'Prison Officer cannot access System Admin endpoints');
  });
});
