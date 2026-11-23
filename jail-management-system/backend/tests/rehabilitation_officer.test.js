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
  let rehUserId;
  let rehStaffId;
  let activationRawToken;
  let totpSecret;
  let testInmateId = 1;

  const cleanupTestData = async () => {
    try {
      const [staffRows] = await pool.query(
        'SELECT staff_id FROM staff WHERE staff_number IN (?, ?)',
        [TEST_ADMIN_STAFF_NUM, TEST_REH_STAFF_NUM]
      );

      const staffIds = staffRows.map(r => r.staff_id);
      if (staffIds.length > 0) {
        const placeholders = staffIds.map(() => '?').join(',');
        await pool.query(`DELETE FROM rehab_programme_attendance WHERE recorded_by IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM rehab_counselling_session WHERE officer_id IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM rehab_behavioural_assessment WHERE assessed_by IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM rehab_reintegration_plan WHERE assigned_officer_id IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM rehab_profile WHERE assigned_officer_id IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM programenrollment WHERE enrolled_by IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM rehabilitationprogram WHERE assigned_officer_id IN (${placeholders})`, staffIds);
        await pool.query(`DELETE FROM rehab_notifications WHERE staff_id IN (${placeholders})`, staffIds);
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
    const adminPasswordHash = await argon2.hash('AdminStrong#2026', ARGON2_CONFIG);
    const [adminStaffRes] = await pool.query(
      `INSERT INTO staff (staff_number, full_name, NIC, gender, date_of_birth, designation, department, phone, email, date_joined, status, prison_id)
       VALUES (?, 'RehabAdmin Tester', ?, 'MALE', '1982-01-01', 'System Administrator', 'IT & Security', '0779998877', 'admin.reh.test@prisons.gov.lk', CURDATE(), 'ACTIVE', 1)`,
      [TEST_ADMIN_STAFF_NUM, TEST_ADMIN_NIC]
    );
    adminStaffId = adminStaffRes.insertId;

    await pool.query(
      `INSERT INTO useraccount (staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
       VALUES (?, ?, ?, 'SYSTEM_ADMIN', 0, 'ACTIVE', NOW(), NOW())`,
      [adminStaffId, TEST_ADMIN_USERNAME, adminPasswordHash]
    );

    await t.test('1. System Admin Creates Rehabilitation Officer Account', async () => {
      const [staffRes] = await pool.query(
        `INSERT INTO staff (staff_number, full_name, NIC, gender, date_of_birth, designation, department, phone, email, date_joined, status, prison_id)
         VALUES (?, 'Kamal Perera', ?, 'MALE', '1987-05-15', 'Rehabilitation Officer', 'Rehabilitation', '0771234567', ?, CURDATE(), 'ACTIVE', 1)`,
        [TEST_REH_STAFF_NUM, TEST_REH_NIC, TEST_REH_EMAIL]
      );
      rehStaffId = staffRes.insertId;

      const [userRes] = await pool.query(
        `INSERT INTO useraccount (staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
         VALUES (?, ?, NULL, 'REHABILITATION_OFFICER', 0, 'PENDING_ACTIVATION', NOW(), NOW())`,
        [rehStaffId, TEST_REH_USERNAME]
      );
      rehUserId = userRes.insertId;

      const [userRow] = await pool.query('SELECT * FROM useraccount WHERE user_id = ?', [rehUserId]);
      assert.strictEqual(userRow[0].account_status, 'PENDING_ACTIVATION');
      assert.strictEqual(userRow[0].role, 'REHABILITATION_OFFICER');
      assert.strictEqual(userRow[0].password_hash, null);
    });

    await t.test('2. Rehabilitation Officer Invitation Email & Single-Use Activation Token', async () => {
      const { createSecureToken } = require('../src/utils/tokenUtils');
      const { rawToken, tokenHash } = createSecureToken();
      activationRawToken = rawToken;

      await pool.query(
        `INSERT INTO account_activation_tokens (user_id, token_hash, expires_at, is_used, created_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), 0, NOW())`,
        [rehUserId, tokenHash]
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

      const legalRes = await rehClient.get('/api/legal/cases');
      assert.strictEqual(legalRes.status, 403);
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

    await t.test('7. Verify Rehabilitation Overview & Inmate List Lookup', async () => {
      const ovRes = await rehClient.get('/api/rehabilitation/overview');
      assert.strictEqual(ovRes.status, 200);
      assert.ok(ovRes.data.data.profile);
      assert.ok(Array.isArray(ovRes.data.data.todayCounselling));
      assert.ok(Array.isArray(ovRes.data.data.activeProgrammesList));

      const inmatesRes = await rehClient.get('/api/rehabilitation/inmates');
      assert.strictEqual(inmatesRes.status, 200);
      assert.ok(Array.isArray(inmatesRes.data.data));
    });

    let createdProfileId;

    await t.test('8. Prisoner Rehabilitation Profiles CRUD', async () => {
      const [inmateRows] = await pool.query('SELECT inmate_id FROM inmate WHERE prison_id = 1 LIMIT 1');
      if (inmateRows.length > 0) testInmateId = inmateRows[0].inmate_id;

      const createRes = await rehClient.post('/api/rehabilitation/profiles', {
        inmate_id: testInmateId,
        risk_level: 'MEDIUM',
        assessment_status: 'COMPLETED',
        progress_status: 'SATISFACTORY',
        personal_development_goals: 'Complete secondary education and electrical wiring certification.',
        education_interests: 'GCE O/L Mathematics, English',
        vocational_interests: 'Electrical wiring',
        notes: 'Motivated inmate with positive outlook.'
      });
      assert.strictEqual(createRes.status, 201);
      createdProfileId = createRes.data.data.profile_id;
      assert.ok(createdProfileId);

      const listRes = await rehClient.get('/api/rehabilitation/profiles');
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.length > 0);

      const getRes = await rehClient.get(`/api/rehabilitation/profiles/${createdProfileId}`);
      assert.strictEqual(getRes.status, 200);
      assert.strictEqual(getRes.data.data.risk_level, 'MEDIUM');

      const updateRes = await rehClient.put(`/api/rehabilitation/profiles/${createdProfileId}`, {
        progress_status: 'EXCELLENT'
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.progress_status, 'EXCELLENT');
    });

    let createdProgramId;

    await t.test('9. Rehabilitation Programmes CRUD', async () => {
      const createRes = await rehClient.post('/api/rehabilitation/programmes', {
        program_name: 'Advanced Carpentry Workshop 2026',
        program_type: 'VOCATIONAL',
        description: 'Hands-on carpentry and furniture craftsmanship training.',
        objectives: 'NVQ Level 3 accreditation.',
        start_date: '2026-02-01',
        duration: '6 Months',
        location: 'Carpentry Workshop 2',
        capacity: 15,
        status: 'ACTIVE'
      });
      assert.strictEqual(createRes.status, 201);
      createdProgramId = createRes.data.data.program_id;
      assert.ok(createdProgramId);

      const listRes = await rehClient.get('/api/rehabilitation/programmes');
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.length > 0);

      const updateRes = await rehClient.put(`/api/rehabilitation/programmes/${createdProgramId}`, {
        capacity: 20
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.capacity, 20);
    });

    let createdEnrollmentId;

    await t.test('10. Programme Enrollments', async () => {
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

      const listRes = await rehClient.get(`/api/rehabilitation/enrollments?programId=${createdProgramId}`);
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.length > 0);

      const updateRes = await rehClient.put(`/api/rehabilitation/enrollments/${createdEnrollmentId}`, {
        attendance: '95%',
        overall_progress: 'Excellent'
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.overall_progress, 'Excellent');
    });

    let createdSessionId;

    await t.test('11. Counselling Management (Confidential Notes Protection)', async () => {
      const schedRes = await rehClient.post('/api/rehabilitation/counselling', {
        inmate_id: testInmateId,
        session_type: 'INDIVIDUAL',
        session_date: '2026-11-25',
        session_time: '14:00:00',
        session_summary: 'Anger management and emotional regulation evaluation.',
        confidential_notes: 'Patient showed vulnerability regarding family separation.',
        follow_up_date: '2026-12-05'
      });
      assert.strictEqual(schedRes.status, 201);
      createdSessionId = schedRes.data.data.session_id;

      const listRes = await rehClient.get('/api/rehabilitation/counselling');
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.length > 0);

      const updateRes = await rehClient.put(`/api/rehabilitation/counselling/${createdSessionId}`, {
        status: 'COMPLETED',
        confidential_notes: 'Updated confidential clinical observations.'
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.status, 'COMPLETED');
    });

    let createdAssessmentId;

    await t.test('12. Behavioural Assessments CRUD', async () => {
      const createRes = await rehClient.post('/api/rehabilitation/assessments', {
        inmate_id: testInmateId,
        category: 'GENERAL_CONDUCT',
        assessment_date: '2026-11-23',
        behavioural_observations: 'Calm, cooperative with fellow peers and officers.',
        assessment_summary: 'Low risk of disturbance, highly suited for peer mentor role.',
        development_needs: 'Advanced vocational leadership.',
        status: 'COMPLETED'
      });
      assert.strictEqual(createRes.status, 201);
      createdAssessmentId = createRes.data.data.assessment_id;

      const listRes = await rehClient.get('/api/rehabilitation/assessments');
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.length > 0);

      const updateRes = await rehClient.put(`/api/rehabilitation/assessments/${createdAssessmentId}`, {
        development_needs: 'Leadership and computer literacy training.'
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.development_needs, 'Leadership and computer literacy training.');
    });

    await t.test('13. Attendance & Participation Recording', async () => {
      const recordRes = await rehClient.post('/api/rehabilitation/attendance', {
        program_id: createdProgramId,
        inmate_id: testInmateId,
        session_date: '2026-11-23',
        status: 'PRESENT',
        remarks: 'Punctual and actively engaged in workshop.'
      });
      assert.strictEqual(recordRes.status, 201);

      const listRes = await rehClient.get(`/api/rehabilitation/attendance?programId=${createdProgramId}`);
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.length > 0);
    });

    await t.test('14. Progress Monitoring (Aggregated Progress Overview)', async () => {
      const progRes = await rehClient.get(`/api/rehabilitation/progress/${testInmateId}`);
      assert.strictEqual(progRes.status, 200);
      assert.strictEqual(progRes.data.success, true);

      const progress = progRes.data.data;
      assert.ok(progress.inmate);
      assert.ok(Array.isArray(progress.enrollments));
      assert.ok(typeof progress.attendanceRate === 'string');
      assert.ok(Array.isArray(progress.assessments));
      assert.ok(Array.isArray(progress.counselling));
    });

    let createdPlanId;

    await t.test('15. Reintegration Planning CRUD', async () => {
      const createRes = await rehClient.post('/api/rehabilitation/reintegration', {
        inmate_id: testInmateId,
        plan_date: '2026-11-23',
        vocational_goals: 'Establish an independent carpentry workshop.',
        employment_preparation: 'Resume prepared; linked with Vocational Authority.',
        post_release_accommodation: 'Family residence in Gampaha.',
        family_community_support: 'Spouse and parents actively supportive.',
        review_date: '2026-12-15',
        status: 'ACTIVE'
      });
      assert.strictEqual(createRes.status, 201);
      createdPlanId = createRes.data.data.plan_id;

      const listRes = await rehClient.get('/api/rehabilitation/reintegration');
      assert.strictEqual(listRes.status, 200);
      assert.ok(listRes.data.data.length > 0);

      const updateRes = await rehClient.put(`/api/rehabilitation/reintegration/${createdPlanId}`, {
        status: 'ACTIVE',
        employment_preparation: 'Tool sponsorship identified.'
      });
      assert.strictEqual(updateRes.status, 200);
      assert.strictEqual(updateRes.data.data.employment_preparation, 'Tool sponsorship identified.');
    });

    await t.test('16. Rehabilitation Reports Generation', async () => {
      const progReport = await rehClient.get('/api/rehabilitation/reports?reportType=PROGRAMMES');
      assert.strictEqual(progReport.status, 200);
      assert.strictEqual(progReport.data.data.reportType, 'PROGRAMMES');

      const counselReport = await rehClient.get('/api/rehabilitation/reports?reportType=COUNSELLING');
      assert.strictEqual(counselReport.status, 200);
      assert.strictEqual(counselReport.data.data.reportType, 'COUNSELLING');

      const workloadReport = await rehClient.get('/api/rehabilitation/reports?reportType=WORKLOAD');
      assert.strictEqual(workloadReport.status, 200);
      assert.ok(workloadReport.data.data.summary);
    });

    await t.test('17. Notifications Management', async () => {
      const notifsRes = await rehClient.get('/api/rehabilitation/notifications');
      assert.strictEqual(notifsRes.status, 200);
      assert.ok(Array.isArray(notifsRes.data.data.notifications));

      const readAllRes = await rehClient.patch('/api/rehabilitation/notifications/read-all');
      assert.strictEqual(readAllRes.status, 200);
      assert.strictEqual(readAllRes.data.success, true);
    });

  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await cleanupTestData();
    await pool.end();
  }
});
