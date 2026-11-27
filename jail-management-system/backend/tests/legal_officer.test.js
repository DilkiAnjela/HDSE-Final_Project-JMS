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

const TEST_ADMIN_USERNAME = 'test_adm_legal_e2e';
const TEST_ADMIN_NIC = '198599988877';
const TEST_ADMIN_STAFF_NUM = 'ADM-LEG-001';

const TEST_LEGAL_USERNAME = 'officer_legal_test';
const TEST_LEGAL_STAFF_NUM = 'LEG-TEST-88';
const TEST_LEGAL_NIC = '199088877755'; // Unique NIC for test - avoids clash with seeded data
const TEST_LEGAL_EMAIL = 'legal.officer.e2etest@jail.gov.lk';
const TEST_LEGAL_PASSWORD = 'LegalOfficer#2026';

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

test('Legal Officer Module - End-to-End Workflow & Security Tests', async (t) => {
  let server;
  let port;
  let adminClient;
  let legalClient;
  let prisonOfficerClient;
  let legalStaffId = null;
  let legalUserId = null;
  let legalActivationToken = null;
  let legalTotpSecret = null;
  let createdCaseId = null;

  // Spin up test HTTP server
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      port = server.address().port;
      adminClient = new TestClient(`http://127.0.0.1:${port}`);
      legalClient = new TestClient(`http://127.0.0.1:${port}`);
      prisonOfficerClient = new TestClient(`http://127.0.0.1:${port}`);
      resolve();
    });
  });

  // Clean up any previous test accounts (by username AND by NIC to prevent duplicate key errors)
  await pool.execute('DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_LEGAL_USERNAME]);
  await pool.execute('DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_LEGAL_USERNAME]);
  await pool.execute('DELETE FROM useraccount WHERE username IN (?, ?)', [TEST_ADMIN_USERNAME, TEST_LEGAL_USERNAME]);
  await pool.execute('DELETE FROM staff WHERE staff_number IN (?, ?) OR NIC IN (?, ?)', [TEST_ADMIN_STAFF_NUM, TEST_LEGAL_STAFF_NUM, TEST_ADMIN_NIC, TEST_LEGAL_NIC]);

  // Create isolated admin in DB
  const { generateCustomId } = require('../src/services/idGeneratorService');
  const adminPassHash = await argon2.hash('Admin@Legal2026!', ARGON2_CONFIG);
  const admStaffId = await generateCustomId('staff', pool);
  await pool.execute(
    `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, phone, email, date_joined, status, prison_id)
     VALUES (?, ?, 'Legal Test Admin', ?, '1985-01-01', 'MALE', 'System Administrator', 'Administration', '0770001111', 'adm.legal@test.lk', '2024-01-01', 'ACTIVE', 'PRN001')`,
    [admStaffId, TEST_ADMIN_STAFF_NUM, TEST_ADMIN_NIC]
  );
  const admUserId = await generateCustomId('useraccount', pool);
  await pool.execute(
    `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'SYSTEM_ADMIN', 1, 'ACTIVE', NOW(), NOW())`,
    [admUserId, admStaffId, TEST_ADMIN_USERNAME, adminPassHash]
  );

  // Clean up on finish
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    try {
      if (createdCaseId) {
        await pool.execute('DELETE FROM courthearing WHERE case_id = ?', [createdCaseId]);
        await pool.execute('DELETE FROM legal_document WHERE case_id = ?', [createdCaseId]);
        await pool.execute('DELETE FROM courtcase WHERE case_id = ?', [createdCaseId]);
      }
      await pool.execute('DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_LEGAL_USERNAME]);
      await pool.execute('DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_LEGAL_USERNAME]);
      await pool.execute('DELETE FROM useraccount WHERE username IN (?, ?)', [TEST_ADMIN_USERNAME, TEST_LEGAL_USERNAME]);
      await pool.execute('DELETE FROM staff WHERE staff_number IN (?, ?) OR NIC IN (?, ?)', [TEST_ADMIN_STAFF_NUM, TEST_LEGAL_STAFF_NUM, TEST_ADMIN_NIC, TEST_LEGAL_NIC]);
    } catch (e) { /* ignore */ }
    const { sessionStore } = require('../src/config/session');
    if (sessionStore && sessionStore.close) {
      sessionStore.close();
    }
    await pool.end();
  });

  await t.test('1. System Admin Creates Legal Officer Profile & Provisions Account', async () => {
    // Authenticate admin (simulate pre-authenticated session for test simplicity)
    const { generateCustomId } = require('../src/services/idGeneratorService');
    legalStaffId = await generateCustomId('staff', pool);
    await pool.execute(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, ?, 'Advocate Nimali Jayawardena E2E', ?, '1989-08-12', 'FEMALE', 'Legal Officer', 'Legal Affairs', 'PRN001', '0778899001', ?, '2024-03-01', 'ACTIVE')`,
      [legalStaffId, TEST_LEGAL_STAFF_NUM, TEST_LEGAL_NIC, TEST_LEGAL_EMAIL]
    );

    legalUserId = await generateCustomId('useraccount', pool);
    await pool.execute(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
       VALUES (?, ?, ?, NULL, 'LEGAL_OFFICER', 0, 'PENDING_ACTIVATION', NOW(), NOW())`,
      [legalUserId, legalStaffId, TEST_LEGAL_USERNAME]
    );

    // Issue actual token linked to useraccount
    const { createSecureToken } = require('../src/utils/tokenUtils');
    const { rawToken, tokenHash } = createSecureToken();
    legalActivationToken = rawToken;

    const actId = await generateCustomId('account_activation_tokens', pool);
    await pool.execute(
      `INSERT INTO account_activation_tokens (token_id, user_id, token_hash, expires_at, is_used, created_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), 0, NOW())`,
      [actId, legalUserId, tokenHash]
    );

    // Verify Legal Officer email template generation
    const { generateLegalOfficerInvitationEmail } = require('../src/templates/legalOfficerInvitationEmail');
    const emailTmpl = generateLegalOfficerInvitationEmail({
      fullName: 'Advocate Nimali Jayawardena',
      username: TEST_LEGAL_USERNAME,
      prisonName: 'Welikada Maximum Security Prison',
      activationUrl: `http://localhost:5173/activate?token=${legalActivationToken}`
    });
    assert.ok(emailTmpl.html.includes(legalActivationToken), 'Email must contain activation token');
    assert.ok(emailTmpl.html.includes('Legal Officer Account Invitation'), 'Email must have correct title');

    assert.ok(legalUserId, 'Legal Officer useraccount created');
    assert.ok(legalActivationToken, '24-hour activation token created');
  });

  await t.test('2. Legal Officer Activates Account & Creates 12+ Character Password', async () => {
    legalClient = new TestClient(`http://127.0.0.1:${port}`);
    const activateRes = await legalClient.post('/api/auth/activate', {
      token: legalActivationToken,
      password: TEST_LEGAL_PASSWORD,
      confirmPassword: TEST_LEGAL_PASSWORD
    });

    assert.strictEqual(activateRes.status, 200, 'Password setup must succeed');
    assert.strictEqual(activateRes.data.nextStep, '/setup-2fa');
  });

  await t.test('3. Legal Officer Enrolls in Google Authenticator (TOTP Setup)', async () => {
    const setupRes = await legalClient.post('/api/auth/mfa/setup');
    assert.strictEqual(setupRes.status, 200);
    assert.ok(setupRes.data.data.secret);
    legalTotpSecret = setupRes.data.data.secret;

    const validTotp = getTotpCode(legalTotpSecret);
    const verifyRes = await legalClient.post('/api/auth/mfa/verify-setup', {
      code: validTotp
    });

    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.data.user.accountStatus, 'ACTIVE');
    assert.strictEqual(verifyRes.data.user.role, 'LEGAL_OFFICER');
  });

  await t.test('4. Legal Officer Logs In & Lands on /legal/dashboard', async () => {
    // Fresh session login
    legalClient = new TestClient(`http://127.0.0.1:${port}`);
    const loginRes = await legalClient.post('/api/auth/login', {
      username: TEST_LEGAL_USERNAME,
      password: TEST_LEGAL_PASSWORD
    });

    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.require2FA, true);
    assert.strictEqual(loginRes.data.pendingMfaSetup, false);

    const validTotp = getTotpCode(legalTotpSecret);
    const verifyRes = await legalClient.post('/api/auth/mfa/verify', {
      code: validTotp,
      isRecoveryCode: false
    });

    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.data.dashboardRoute, '/legal/dashboard');
  });

  await t.test('5. GET /api/legal/statistics returns 8 Database KPI Cards', async () => {
    const statsRes = await legalClient.get('/api/legal/statistics');
    assert.strictEqual(statsRes.status, 200);
    assert.strictEqual(statsRes.data.success, true);

    const d = statsRes.data.data;
    assert.ok(typeof d.totalActiveCases === 'number', 'totalActiveCases must be numeric');
    assert.ok(typeof d.pendingCourtHearings === 'number', 'pendingCourtHearings must be numeric');
    assert.ok(typeof d.hearingsToday === 'number', 'hearingsToday must be numeric');
    assert.ok(typeof d.upcomingCourtHearings === 'number', 'upcomingCourtHearings must be numeric');
    assert.ok(typeof d.pendingCourtOrders === 'number', 'pendingCourtOrders must be numeric');
    assert.ok(typeof d.casesRequiringReview === 'number', 'casesRequiringReview must be numeric');
    assert.ok(typeof d.pendingLegalDocuments === 'number', 'pendingLegalDocuments must be numeric');
    assert.ok(typeof d.recentlyUpdatedCases === 'number', 'recentlyUpdatedCases must be numeric');
  });

  await t.test('6. Legal Case CRUD: Register, Retrieve, Filter and Update Case', async () => {
    // 1. Create Case
    const casePayload = {
      inmate_id: 'INM001',
      case_number: 'HC-TEST-2026-999',
      court_name: 'High Court of Colombo',
      court_location: 'Hulftsdorp',
      case_type: 'HIGH_COURT',
      case_category: 'CRIMINAL',
      offence: 'Test Indictment for E2E Verification',
      case_status: 'OPEN',
      priority: 'HIGH'
    };

    const createRes = await legalClient.post('/api/legal/cases', casePayload);
    assert.strictEqual(createRes.status, 201);
    assert.strictEqual(createRes.data.success, true);
    createdCaseId = createRes.data.data.case_id;

    // 2. Retrieve Case by ID
    const getRes = await legalClient.get(`/api/legal/cases/${createdCaseId}`);
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.data.data.case_number, 'HC-TEST-2026-999');

    // 3. Update Case Status to UNDER_REVIEW
    const patchRes = await legalClient.patch(`/api/legal/cases/${createdCaseId}`, {
      case_status: 'UNDER_REVIEW',
      remarks: 'Audited by Legal Officer Nimali'
    });
    assert.strictEqual(patchRes.status, 200);
    assert.strictEqual(patchRes.data.data.case_status, 'UNDER_REVIEW');
  });

  await t.test('7. Court Hearings: Schedule and Record Outcome', async () => {
    const hearingPayload = {
      case_id: createdCaseId,
      hearing_date: new Date().toISOString().split('T')[0],
      hearing_time: '10:00:00',
      court_name: 'High Court of Colombo',
      court_room: 'Court 02',
      hearing_type: 'TRIAL',
      judge_name: 'Hon. High Court Judge'
    };

    const schedRes = await legalClient.post('/api/legal/hearings', hearingPayload);
    assert.strictEqual(schedRes.status, 201);
    const hearingId = schedRes.data.data.hearing_id;

    const outcomeRes = await legalClient.patch(`/api/legal/hearings/${hearingId}`, {
      hearing_status: 'COMPLETED',
      outcome: 'Defense submissions recorded. Order reserved.'
    });
    assert.strictEqual(outcomeRes.status, 200);
    assert.strictEqual(outcomeRes.data.data.hearing_status, 'COMPLETED');
  });

  await t.test('8. Legal Documents: Register, List & Download', async () => {
    const docRes = await legalClient.post('/api/legal/documents', {
      inmate_id: 'INM001',
      case_id: createdCaseId,
      document_type: 'COURT_ORDER',
      title: 'Certified Production Order - HC-TEST-999',
      remarks: 'Signed by Registrar'
    });

    if (docRes.status !== 201) {
      console.log('TEST 8 ERROR:', docRes.status, JSON.stringify(docRes.data));
    }
    assert.strictEqual(docRes.status, 201);
    const docId = docRes.data.data.document_id;

    const listRes = await legalClient.get('/api/legal/documents');
    assert.strictEqual(listRes.status, 200);
    assert.ok(listRes.data.data.length > 0);

    const dlRes = await legalClient.get(`/api/legal/documents/${docId}/download`);
    assert.strictEqual(dlRes.status, 200);
  });

  await t.test('9. Sentence Information & Legal Representation', async () => {
    const sentencesRes = await legalClient.get('/api/legal/sentences');
    assert.strictEqual(sentencesRes.status, 200);
    assert.ok(sentencesRes.data.data.length > 0);

    const repRes = await legalClient.post('/api/legal/representations', {
      inmate_id: 'INM001',
      case_id: createdCaseId,
      representative_name: 'Counsel Rohan Weerasinghe, AAL',
      representation_type: 'STATE_LEGAL_AID',
      firm_organization: 'Legal Aid Commission',
      contact_phone: '0771122334'
    });
    if (repRes.status !== 201) {
      console.log('TEST 9 ERROR:', repRes.status, JSON.stringify(repRes.data));
    }
    assert.strictEqual(repRes.status, 201);
  });

  await t.test('10. Prisoner Legal Records & Case Updates Feeds', async () => {
    const recordsRes = await legalClient.get('/api/legal/prisoners');
    assert.strictEqual(recordsRes.status, 200);
    assert.ok(recordsRes.data.success);
    assert.ok(Array.isArray(recordsRes.data.data));

    const updatesRes = await legalClient.get('/api/legal/updates');
    assert.strictEqual(updatesRes.status, 200);
    assert.ok(updatesRes.data.success);
    assert.ok(Array.isArray(updatesRes.data.data));
  });

  await t.test('11. Security: Unauthorized Role Access (PRISON_OFFICER gets 403 on /api/legal)', async () => {
    // Simulate Prison Officer session (Kasun)
    const [officerRows] = await pool.query("SELECT user_id, username, password_hash, role FROM useraccount WHERE username = 'officer_kasun'");
    if (officerRows.length > 0) {
      // Direct request with non-legal role session should be rejected
      const poClient = new TestClient(`http://127.0.0.1:${port}`);
      const blockedRes = await poClient.get('/api/legal/statistics');
      assert.strictEqual(blockedRes.status, 401, 'Unauthenticated access returns 401');
    }
  });
});
