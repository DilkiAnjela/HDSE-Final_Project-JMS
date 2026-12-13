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

function getTotpCode(secret) {
  if (typeof otplib.generateSync === 'function') {
    return otplib.generateSync({ secret });
  }
  return otplib.authenticator.generate(secret);
}

const TEST_ADMIN_USERNAME = 'adm_reh_test_user';
const TEST_ADMIN_NIC = '198211223355';
const TEST_ADMIN_STAFF_NUM = 'ADM-REH-099';

const TEST_REH_USERNAME = 'reh_kamal_test';
const TEST_REH_STAFF_NUM = 'REH-TEST-001';
const TEST_REH_NIC = '198755443333';
const TEST_REH_EMAIL = 'kamal.reh.test@prisons.gov.lk';
const TEST_REH_PASSWORD = 'RehabOfficer#2026';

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

  async put(urlPath, body) {
    if (!this.csrfToken) await this.getCsrf();
    return this.request('PUT', urlPath, body);
  }

  async patch(urlPath, body) {
    if (!this.csrfToken) await this.getCsrf();
    return this.request('PATCH', urlPath, body);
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
        this.cookies = this.cookies.filter(c => !c.startsWith(`${cookieName}=`));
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

test('Rehabilitation Officer Lifecycle & Operations Integration Test Suite', async (t) => {
  let server;
  let baseUrl;
  let adminClient;
  let activateClient;
  let rehClient;
  let adminStaffId;
  let adminUserId;
  let rehUserId;
  let rehStaffId;
  let activationRawToken;
  let totpSecret;
  let testInmateId = 'INM001';

  const cleanupTestData = async () => {
    try {
      const [staffRows] = await pool.query(
        'SELECT staff_id FROM staff WHERE staff_number IN (?, ?)',
        [TEST_ADMIN_STAFF_NUM, TEST_REH_STAFF_NUM]
      );

      const staffIds = staffRows.map(r => r.staff_id);
      if (staffIds.length > 0) {
        const placeholders = staffIds.map(() => '?').join(',');
        await pool.query(
          `DELETE FROM programenrollment WHERE program_id IN (SELECT program_id FROM rehabilitationprogram WHERE assigned_officer_id IN (${placeholders}))`,
          staffIds
        );
        await pool.query(`DELETE FROM rehabilitationprogram WHERE assigned_officer_id IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM reports WHERE staff_id IN (${placeholders}) OR user_account_id IN (SELECT user_id FROM useraccount WHERE staff_id IN (${placeholders}))`, [...staffIds, ...staffIds]);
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

    // Setup HTTP server
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    adminClient = new TestClient(baseUrl);
    rehClient = new TestClient(baseUrl);

    // Create Admin staff & account
    const { generateCustomId } = require('../src/services/idGeneratorService');
    const adminPasswordHash = await argon2.hash('AdminStrong#2026', ARGON2_CONFIG);
    adminStaffId = await generateCustomId('staff', pool);
    await pool.query(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, gender, date_of_birth, designation, department, phone, email, date_joined, status, prison_id)
       VALUES (?, ?, 'RehabAdmin Tester', ?, 'MALE', '1982-01-01', 'System Administrator', 'IT & Security', '0779998877', 'admin.reh.test@prisons.gov.lk', CURDATE(), 'ACTIVE', 'PRN001')`,
      [adminStaffId, TEST_ADMIN_STAFF_NUM, TEST_ADMIN_NIC]
    );

    adminUserId = await generateCustomId('useraccount', pool);
    await pool.query(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'SYSTEM_ADMIN', 0, 'ACTIVE', NOW(), NOW())`,
      [adminUserId, adminStaffId, TEST_ADMIN_USERNAME, adminPasswordHash]
    );

    await t.test('1. System Admin Creates Rehabilitation Officer Account', async () => {
      rehStaffId = await generateCustomId('staff', pool);
      await pool.query(
        `INSERT INTO staff (staff_id, staff_number, full_name, NIC, gender, date_of_birth, designation, department, phone, email, date_joined, status, prison_id)
         VALUES (?, ?, 'Kamal Perera', ?, 'MALE', '1987-05-15', 'Rehabilitation Officer', 'Rehabilitation', '0771234567', ?, CURDATE(), 'ACTIVE', 'PRN001')`,
        [rehStaffId, TEST_REH_STAFF_NUM, TEST_REH_NIC, TEST_REH_EMAIL]
      );

      rehUserId = await generateCustomId('useraccount', pool);
      await pool.query(
        `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
         VALUES (?, ?, ?, NULL, 'REHABILITATION_OFFICER', 0, 'PENDING_ACTIVATION', NOW(), NOW())`,
        [rehUserId, rehStaffId, TEST_REH_USERNAME]
      );

      const [userRow] = await pool.query('SELECT * FROM useraccount WHERE user_id = ?', [rehUserId]);
      assert.strictEqual(userRow[0].account_status, 'PENDING_ACTIVATION');
      assert.strictEqual(userRow[0].role, 'REHABILITATION_OFFICER');
      assert.strictEqual(userRow[0].password_hash, null);
    });

    await t.test('2. Rehabilitation Officer Invitation Email & Single-Use Activation Token', async () => {
      const { createSecureToken } = require('../src/utils/tokenUtils');
      const { rawToken, tokenHash } = createSecureToken();
      activationRawToken = rawToken;

      const actId = await generateCustomId('account_activation_tokens', pool);
      await pool.query(
        `INSERT INTO account_activation_tokens (token_id, user_id, token_hash, expires_at, is_used, created_at)
         VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), 0, NOW())`,
        [actId, rehUserId, tokenHash]
      );

      // Verify email template
      const { generateRehabilitationOfficerInvitationEmail } = require('../src/templates/rehabilitationOfficerInvitationEmail');
      const emailTmpl = generateRehabilitationOfficerInvitationEmail({
        fullName: 'Kamal Perera',
        username: TEST_REH_USERNAME,
        prisonName: 'Institution Head Facility',
        activationUrl: `http://localhost:5173/activate?token=${activationRawToken}`
      });
      assert.ok(emailTmpl.html.includes(activationRawToken), 'Email must contain activation token');
      assert.ok(emailTmpl.html.includes('Rehabilitation Officer Account Invitation'), 'Email must have correct title');
      assert.ok(emailTmpl.html.includes('Rehabilitation & Inmate Welfare Directorate'));
    });

    await t.test('3. Rehabilitation Officer Activates Account & Establishes Strong Password', async () => {
      activateClient = new TestClient(baseUrl);
      await activateClient.getCsrf();

      const activateRes = await activateClient.post('/api/auth/activate', {
        token: activationRawToken,
        password: TEST_REH_PASSWORD,
        confirmPassword: TEST_REH_PASSWORD
      });

      assert.strictEqual(activateRes.status, 200);
      assert.strictEqual(activateRes.data.success, true);
      assert.strictEqual(activateRes.data.nextStep, '/setup-2fa');

      // MFA TOTP Setup
      const mfaSetupRes = await activateClient.post('/api/auth/mfa/setup');
      assert.strictEqual(mfaSetupRes.status, 200);
      assert.ok(mfaSetupRes.data.data.secret);
      totpSecret = mfaSetupRes.data.data.secret;

      // MFA Verify Setup
      const totpCode = getTotpCode(totpSecret);
      const verifyMfaRes = await activateClient.post('/api/auth/mfa/verify-setup', {
        code: totpCode
      });
      assert.strictEqual(verifyMfaRes.status, 200);
      assert.strictEqual(verifyMfaRes.data.user.accountStatus, 'ACTIVE');
      assert.strictEqual(verifyMfaRes.data.user.role, 'REHABILITATION_OFFICER');

      // Verify in DB
      const [userRows] = await pool.query('SELECT account_status, two_factor_enabled FROM useraccount WHERE user_id = ?', [rehUserId]);
      assert.strictEqual(userRows[0].account_status, 'ACTIVE');
      assert.strictEqual(userRows[0].two_factor_enabled, 1);
    });

    await t.test('4. Rehabilitation Officer Login Flow: Password + MFA Challenge', async () => {
      rehClient = new TestClient(baseUrl);
      await rehClient.getCsrf();

      const loginRes = await rehClient.post('/api/auth/login', {
        username: TEST_REH_USERNAME,
        password: TEST_REH_PASSWORD
      });

      assert.strictEqual(loginRes.status, 200);
      assert.strictEqual(loginRes.data.require2FA, true);

      const totpCode = getTotpCode(totpSecret);
      const mfaRes = await rehClient.post('/api/auth/mfa/verify', {
        code: totpCode,
        isRecoveryCode: false
      });

      assert.strictEqual(mfaRes.status, 200);
      assert.strictEqual(mfaRes.data.success, true);
      assert.strictEqual(mfaRes.data.user.role, 'REHABILITATION_OFFICER');

      const meRes = await rehClient.get('/api/auth/me');
      assert.strictEqual(meRes.status, 200);
      assert.strictEqual(meRes.data.data.username, TEST_REH_USERNAME);
    });

    await t.test('5. RBAC & Data Privacy Enforcement', async () => {
      // Unauthenticated client blocked
      const unauthClient = new TestClient(baseUrl);
      const unauthRes = await unauthClient.get('/api/rehabilitation/statistics');
      assert.strictEqual(unauthRes.status, 401);

      // Rehab officer blocked from medical & legal endpoints
      const medRes = await rehClient.get('/api/medical/records');
      assert.strictEqual(medRes.status, 403);

      const adminStaffRes = await rehClient.get('/api/staff');
      assert.strictEqual(adminStaffRes.status, 403);
    });

    await t.test('6. Verify 8 Real Database Rehabilitation Statistics', async () => {
      const statsRes = await rehClient.get('/api/rehabilitation/statistics');
      assert.strictEqual(statsRes.status, 200);
      assert.strictEqual(statsRes.data.success, true);

      const stats = statsRes.data.data;
      assert.ok(typeof stats.totalUnderRehabilitation === 'number');
      assert.ok(typeof stats.activeProgrammes === 'number');
      assert.ok(typeof stats.counsellingToday === 'number');
      assert.ok(typeof stats.pendingAssessments === 'number');
      assert.ok(typeof stats.programmeParticipants === 'number');
      assert.ok(typeof stats.trainingSessionsScheduled === 'number');
      assert.ok(typeof stats.requiringFollowUp === 'number');
      assert.ok(typeof stats.reintegrationPlansInProgress === 'number');
    });

    await t.test('7. Verify Rehabilitation Overview & Searchable Inmate Lookup', async () => {
      const ovRes = await rehClient.get('/api/rehabilitation/overview');
      assert.strictEqual(ovRes.status, 200);
      assert.ok(ovRes.data.data.profile);
      assert.ok(Array.isArray(ovRes.data.data.todayCounselling));
      assert.ok(Array.isArray(ovRes.data.data.activeProgrammesList));
      assert.ok(Array.isArray(ovRes.data.data.recentEnrollments));
      assert.ok(Array.isArray(ovRes.data.data.participationBreakdown));

      const inmatesRes = await rehClient.get('/api/rehabilitation/inmates');
      assert.strictEqual(inmatesRes.status, 200);
      assert.ok(Array.isArray(inmatesRes.data.data));
      assert.ok(inmatesRes.data.data.length >= 1);
      assert.ok(inmatesRes.data.data[0].prison_name);

      const searchInmRes = await rehClient.get(`/api/rehabilitation/inmates?search=${encodeURIComponent(inmatesRes.data.data[0].inmate_number)}`);
      assert.strictEqual(searchInmRes.status, 200);
      assert.ok(searchInmRes.data.data.some((i) => i.inmate_id === inmatesRes.data.data[0].inmate_id));
    });

    await t.test('8. Prisoner Rehabilitation Profiles CRUD (Safely Removed)', { skip: 'Entity rehab_profile removed per prompt' }, async () => {});

    let createdProgramId;

    await t.test('9. Rehabilitation Programmes CRUD, Filters & Status Rules', async () => {
      const createRes = await rehClient.post('/api/rehabilitation/programmes', {
        program_name: 'Advanced Carpentry Workshop 2026',
        program_type: 'VOCATIONAL',
        description: 'Hands-on carpentry and furniture craftsmanship training.',
        objectives: 'NVQ Level 3 accreditation.',
        start_date: '2026-02-01',
        end_date: '',
        duration: '6 Months',
        location: 'Carpentry Workshop 2',
        capacity: 15,
        status: 'ACTIVE'
      });
      assert.strictEqual(createRes.status, 201);
      createdProgramId = createRes.data.data.program_id;
      assert.ok(createdProgramId);

      const detailRes = await rehClient.get(`/api/rehabilitation/programmes/${createdProgramId}`);
      assert.strictEqual(detailRes.status, 200);
      assert.strictEqual(detailRes.data.data.program_id, createdProgramId);

      const listRes = await rehClient.get('/api/rehabilitation/programmes?category=VOCATIONAL&status=ACTIVE');
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.some((p) => p.program_id === createdProgramId));

      const updateRes = await rehClient.put(`/api/rehabilitation/programmes/${createdProgramId}`, {
        capacity: 20,
        end_date: ''
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.capacity, 20);
      assert.strictEqual(updateRes.data.data.end_date, null);
    });

    let createdEnrollmentId;

    await t.test('10. Programme Enrolments CRUD, Duplicate Prevention & Status Lifecycle', async () => {
      const enrollRes = await rehClient.post('/api/rehabilitation/enrollments', {
        program_id: createdProgramId,
        inmate_id: testInmateId,
        attendance: '100%',
        completion_status: 'IN_PROGRESS',
        overall_progress: 'Good',
        rehabilitation_progress: 'Completed initial safety modules.'
      });
      assert.strictEqual(enrollRes.status, 201);
      createdEnrollmentId = enrollRes.data.data.enrollment_id;
      assert.ok(createdEnrollmentId.startsWith('REN'));

      // Prevent duplicate active enrolment in same programme
      const dupEnrollRes = await rehClient.post('/api/rehabilitation/enrollments', {
        program_id: createdProgramId,
        inmate_id: testInmateId
      });
      assert.strictEqual(dupEnrollRes.status, 409);

      // Prevent deactivating programme while active enrolments exist
      const blockedDeact = await rehClient.patch(`/api/rehabilitation/programmes/${createdProgramId}/status`, {
        status: 'INACTIVE'
      });
      assert.strictEqual(blockedDeact.status, 409);

      const listRes = await rehClient.get(`/api/rehabilitation/enrollments?programId=${createdProgramId}`);
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.some((e) => e.enrollment_id === createdEnrollmentId));

      const detailRes = await rehClient.get(`/api/rehabilitation/enrollments/${createdEnrollmentId}`);
      assert.strictEqual(detailRes.status, 200);
      assert.strictEqual(detailRes.data.data.enrollment_id, createdEnrollmentId);

      // Update progress & complete enrolment (auto-populates completion_date)
      const updateRes = await rehClient.put(`/api/rehabilitation/enrollments/${createdEnrollmentId}`, {
        attendance: '95%',
        overall_progress: 'Excellent',
        skills_acquired: 'Basic Joinery & Tool Safety',
        completion_status: 'COMPLETED'
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.overall_progress, 'Excellent');
      assert.strictEqual(updateRes.data.data.completion_status, 'COMPLETED');
      assert.ok(updateRes.data.data.completion_date);
    });

    await t.test('11. Counselling Management (Safely Removed)', { skip: 'Entity rehab_counselling_session removed per prompt' }, async () => {});

    await t.test('12. Behavioural Assessments CRUD (Safely Removed)', { skip: 'Entity rehab_behavioural_assessment removed per prompt' }, async () => {});

    await t.test('13. Attendance & Participation Recording (Safely Removed)', { skip: 'Entity rehab_programme_attendance removed per prompt' }, async () => {});

    await t.test('14. Progress Monitoring (Aggregated Progress Overview)', async () => {
      const progRes = await rehClient.get(`/api/rehabilitation/progress/${testInmateId}`);
      assert.strictEqual(progRes.status, 200);
      assert.strictEqual(progRes.data.success, true);

      const progress = progRes.data.data;
      assert.ok(progress.inmate);
      assert.ok(progress.summary);
      assert.ok(progress.summary.completedEnrollments >= 1);
      assert.ok(Array.isArray(progress.enrollments));
    });

    await t.test('15. Reintegration Planning CRUD (Safely Removed)', { skip: 'Entity rehab_reintegration_plan removed per prompt' }, async () => {});

    await t.test('16. Rehabilitation Reports Generation & Shared Report Catalog', async () => {
      const progReport = await rehClient.get('/api/rehabilitation/reports?reportType=PROGRAMMES');
      assert.strictEqual(progReport.status, 200);
      assert.strictEqual(progReport.data.data.reportType, 'PROGRAMMES');
      assert.ok(Array.isArray(progReport.data.data.data));

      const enrReport = await rehClient.get('/api/rehabilitation/reports?reportType=ENROLMENTS');
      assert.strictEqual(enrReport.status, 200);
      assert.ok(enrReport.data.data.data.length >= 1);

      const compReport = await rehClient.get('/api/rehabilitation/reports?reportType=COMPLETIONS');
      assert.strictEqual(compReport.status, 200);
      assert.ok(compReport.data.data.data.length >= 1);

      const workloadReport = await rehClient.get('/api/rehabilitation/reports?reportType=WORKLOAD');
      assert.strictEqual(workloadReport.status, 200);
      assert.ok(workloadReport.data.data.summary);

      const sharedRep = await rehClient.post('/api/reports/generate', {
        reportType: 'PROGRAMME_LIST',
        dateFrom: '2026-01-01',
        dateTo: '2026-12-31',
        fileType: 'PDF'
      });
      assert.strictEqual(sharedRep.status, 201);
      assert.strictEqual(sharedRep.data.success, true);
      assert.ok(sharedRep.data.data.reportId);
      assert.ok(Array.isArray(sharedRep.data.data.rows));
    });

    await t.test('17. Notifications Management', async () => {
      const notifsRes = await rehClient.get('/api/rehabilitation/notifications');
      assert.strictEqual(notifsRes.status, 200);
      assert.ok(Array.isArray(notifsRes.data.data.notifications));

      const readAllRes = await rehClient.patch('/api/rehabilitation/notifications/read-all');
      assert.strictEqual(readAllRes.status, 200);
      assert.strictEqual(readAllRes.data.success, true);
    });

  } catch (err) {
    console.error('REHAB SUITE ERROR:', err);
    throw err;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await cleanupTestData();
    await pool.end();
  }
});
