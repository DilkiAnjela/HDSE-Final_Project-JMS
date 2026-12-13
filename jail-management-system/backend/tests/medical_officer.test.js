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

const TEST_ADMIN_USERNAME = 'adm_med_test_user';
const TEST_ADMIN_NIC = '198211223344';
const TEST_ADMIN_STAFF_NUM = 'ADM-MED-099';

const TEST_MED_USERNAME = 'doc_ruwan_test';
const TEST_MED_STAFF_NUM = 'MED-TEST-001';
const TEST_MED_NIC = '198755443322';
const TEST_MED_EMAIL = 'doc.ruwan.test@prisons.gov.lk';
const TEST_MED_PASSWORD = 'MedicalOfficer#2026';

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
        this.cookies = this.cookies.filter(c => !c.startsWith(cookieName + '='));
        this.cookies.push(cookiePart);
      }
    }

    const newCsrf = res.headers.get('x-csrf-token');
    if (newCsrf) {
      this.csrfToken = newCsrf;
    }

    let json = null;
    const text = await res.text();
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }

    return { status: res.status, headers: res.headers, data: json };
  }
}

test('Medical Officer Complete Integration and Clinical Lifecycle Suite', async (t) => {
  let server;
  let baseUrl;
  let testPort;
  let adminUserId;
  let adminStaffId;
  let medUserId;
  let medStaffId;
  let activationRawToken;
  let totpSecret;
  let createdRecordId;
  let createdAppointmentId;
  let createdMedicationId;
  let createdTreatmentId;
  let createdEmergencyId;
  let createdReferralId;
  let notificationId;

  // Setup test server
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      testPort = server.address().port;
      baseUrl = `http://127.0.0.1:${testPort}`;
      resolve();
    });
  });

  const cleanupTestData = async () => {
    try {
      await pool.query('DELETE FROM medicalrecord WHERE assigned_medical_officer_id IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM account_activation_tokens WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_MED_USERNAME]);
      await pool.query('DELETE FROM mfa_recovery_codes WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?))', [TEST_ADMIN_USERNAME, TEST_MED_USERNAME]);
      await pool.query('DELETE FROM useraccount WHERE username IN (?, ?)', [TEST_ADMIN_USERNAME, TEST_MED_USERNAME]);
      await pool.query('DELETE FROM staff WHERE staff_number IN (?, ?) OR NIC IN (?, ?)', [TEST_ADMIN_STAFF_NUM, TEST_MED_STAFF_NUM, TEST_ADMIN_NIC, TEST_MED_NIC]);
    } catch (e) {
      // Ignore
    }
  };

  await cleanupTestData();

  // Seed test System Admin
  const { generateCustomId } = require('../src/services/idGeneratorService');
  const adminHash = await argon2.hash('AdminSecure#2026', ARGON2_CONFIG);
  adminStaffId = await generateCustomId('staff', pool);
  await pool.query(
    `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
     VALUES (?, ?, 'Test Admin Medical', ?, '1985-01-01', 'OTHER', 'System Administrator', 'IT & Security', 'PRN001', '+94770001122', 'adm.med@jail.gov.lk', '2023-01-01', 'ACTIVE')`,
    [adminStaffId, TEST_ADMIN_STAFF_NUM, TEST_ADMIN_NIC]
  );

  adminUserId = await generateCustomId('useraccount', pool);
  await pool.query(
    `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at)
     VALUES (?, ?, ?, ?, 'SYSTEM_ADMIN', 0, 'ACTIVE', NOW())`,
    [adminUserId, adminStaffId, TEST_ADMIN_USERNAME, adminHash]
  );

  const adminClient = new TestClient(baseUrl);
  let medClient = new TestClient(baseUrl);
  let activateClient;

  t.after(async () => {
    await cleanupTestData();
    if (server) await new Promise((resolve) => server.close(resolve));
    const { sessionStore } = require('../src/config/session');
    if (sessionStore && sessionStore.close) {
      sessionStore.close();
    }
    await pool.end();
  });

  await t.test('1. System Admin Logs In to Provision Medical Officer', async () => {
    await adminClient.getCsrf();
    const loginRes = await adminClient.post('/api/auth/login', {
      username: TEST_ADMIN_USERNAME,
      password: 'AdminSecure#2026'
    });
    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.success, true);
    assert.strictEqual(loginRes.data.user.role, 'SYSTEM_ADMIN');
  });

  await t.test('2. System Admin Provisions Medical Officer Profile', async () => {
    medStaffId = await generateCustomId('staff', pool);
    await pool.query(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, ?, 'Dr. Ruwan Test Wickramasinghe', ?, '1987-04-12', 'MALE', 'Medical Officer', 'Medical', 'PRN001', '+94778899001', ?, '2026-01-15', 'ACTIVE')`,
      [medStaffId, TEST_MED_STAFF_NUM, TEST_MED_NIC, TEST_MED_EMAIL]
    );

    medUserId = await generateCustomId('useraccount', pool);
    await pool.query(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
       VALUES (?, ?, ?, NULL, 'MEDICAL_OFFICER', 0, 'PENDING_ACTIVATION', NOW(), NOW())`,
      [medUserId, medStaffId, TEST_MED_USERNAME]
    );

    // Verify linked user account
    const [userRows] = await pool.query('SELECT * FROM useraccount WHERE username = ?', [TEST_MED_USERNAME]);
    assert.strictEqual(userRows.length, 1);
    assert.strictEqual(userRows[0].role, 'MEDICAL_OFFICER');
    assert.strictEqual(userRows[0].account_status, 'PENDING_ACTIVATION');
    assert.strictEqual(userRows[0].password_hash, null);
  });

  await t.test('3. Medical Officer Activation Email & Token Generation', async () => {
    // Generate activation token directly for reliable e2e test token
    const { createSecureToken } = require('../src/utils/tokenUtils');
    const { rawToken, tokenHash } = createSecureToken();
    activationRawToken = rawToken;

    const actId = await generateCustomId('account_activation_tokens', pool);
    await pool.query(
      `INSERT INTO account_activation_tokens (token_id, user_id, token_hash, expires_at, is_used, created_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), 0, NOW())`,
      [actId, medUserId, tokenHash]
    );

    // Verify Medical Officer invitation email template
    const { generateMedicalOfficerInvitationEmail } = require('../src/templates/medicalOfficerInvitationEmail');
    const emailTmpl = generateMedicalOfficerInvitationEmail({
      fullName: 'Dr. Ruwan Test Wickramasinghe',
      username: TEST_MED_USERNAME,
      prisonName: 'Welikada Maximum Security Prison Infirmary',
      activationUrl: `http://localhost:5173/activate?token=${activationRawToken}`
    });
    assert.ok(emailTmpl.html.includes(activationRawToken), 'Email must contain activation token');
    assert.ok(emailTmpl.html.includes('Medical Officer Account Invitation'), 'Email must have correct title');
    assert.ok(emailTmpl.html.includes('Health & Medical Services Directorate'));
  });

  await t.test('4. Medical Officer Activates Account & Establishes Password', async () => {
    activateClient = new TestClient(baseUrl);
    await activateClient.getCsrf();

    const activateRes = await activateClient.post('/api/auth/activate', {
      token: activationRawToken,
      password: TEST_MED_PASSWORD,
      confirmPassword: TEST_MED_PASSWORD
    });

    assert.strictEqual(activateRes.status, 200);
    assert.strictEqual(activateRes.data.success, true);
    assert.strictEqual(activateRes.data.nextStep, '/setup-2fa');

    // Enroll in MFA TOTP
    const mfaSetupRes = await activateClient.post('/api/auth/mfa/setup');
    assert.strictEqual(mfaSetupRes.status, 200);
    assert.ok(mfaSetupRes.data.data.secret);
    totpSecret = mfaSetupRes.data.data.secret;

    // Verify TOTP enrollment
    const totpCode = getTotpCode(totpSecret);
    const verifyMfaRes = await activateClient.post('/api/auth/mfa/verify-setup', {
      code: totpCode
    });
    assert.strictEqual(verifyMfaRes.status, 200);
    assert.strictEqual(verifyMfaRes.data.user.accountStatus, 'ACTIVE');
    assert.strictEqual(verifyMfaRes.data.user.role, 'MEDICAL_OFFICER');

    // Verify account state in database is ACTIVE
    const [userRows] = await pool.query('SELECT account_status, two_factor_enabled FROM useraccount WHERE user_id = ?', [medUserId]);
    assert.strictEqual(userRows[0].account_status, 'ACTIVE');
    assert.strictEqual(userRows[0].two_factor_enabled, 1);
  });

  await t.test('5. Medical Officer Logs In with Password + MFA Challenge', async () => {
    medClient = new TestClient(baseUrl);
    await medClient.getCsrf();

    // Step A: Primary login credentials
    const loginRes = await medClient.post('/api/auth/login', {
      username: TEST_MED_USERNAME,
      password: TEST_MED_PASSWORD
    });

    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.require2FA, true);

    // Step B: Submit MFA TOTP challenge
    const totpCode = getTotpCode(totpSecret);
    const mfaRes = await medClient.post('/api/auth/mfa/verify', {
      code: totpCode,
      isRecoveryCode: false
    });

    assert.strictEqual(mfaRes.status, 200);
    assert.strictEqual(mfaRes.data.success, true);
    assert.strictEqual(mfaRes.data.user.role, 'MEDICAL_OFFICER');
  });

  await t.test('6. RBAC Security: Non-medical blocked from /api/medical, Doctor blocked from /api/legal', async () => {
    // Admin attempting to access medical records without role
    const adminMedCheck = await adminClient.get('/api/medical/records');
    assert.strictEqual(adminMedCheck.status, 403);

    // Medical officer attempting to access legal cases
    const medLegalCheck = await medClient.get('/api/legal/cases');
    assert.strictEqual(medLegalCheck.status, 403);
  });

  await t.test('7. Medical Officer Statistics: 8 Actual Database KPI Metrics', async () => {
    const res = await medClient.get('/api/medical/statistics');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    const d = res.data.data;
    assert.strictEqual(typeof d.totalMedicalRecords, 'number');
    assert.strictEqual(typeof d.requiringAttention, 'number');
    assert.strictEqual(typeof d.appointmentsToday, 'number');
    assert.strictEqual(typeof d.pendingAssessments, 'number');
    assert.strictEqual(typeof d.activeTreatments, 'number');
    assert.strictEqual(typeof d.pendingMedications, 'number');
    assert.strictEqual(typeof d.emergencyCases, 'number');
    assert.strictEqual(typeof d.pendingReferrals, 'number');
    assert.ok(d.totalMedicalRecords >= 4);
  });

  await t.test('8. Medical Officer Overview & Doctor Profile', async () => {
    const overviewRes = await medClient.get('/api/medical/overview');
    assert.strictEqual(overviewRes.status, 200);
    assert.strictEqual(overviewRes.data.success, true);
    assert.ok(overviewRes.data.data.todayAppointments);
    assert.ok(overviewRes.data.data.activeEmergencies);

    const profileRes = await medClient.get('/api/medical/profile');
    assert.strictEqual(profileRes.status, 200);
    assert.strictEqual(profileRes.data.data.staff_number, TEST_MED_STAFF_NUM);
    assert.strictEqual(profileRes.data.data.designation, 'Medical Officer');
  });

  await t.test('9. Inmate Selection API & Prisoner Medical Records CRUD + Archive Operations', async () => {
    // 9a. Inmate selection list (real DB records + search filtering + prison scope)
    const inmatesRes = await medClient.get('/api/medical/inmates');
    assert.strictEqual(inmatesRes.status, 200);
    assert.strictEqual(inmatesRes.data.success, true);
    assert.ok(Array.isArray(inmatesRes.data.data));
    assert.ok(inmatesRes.data.data.length >= 1, 'Facility inmates must load cleanly');
    const firstInmate = inmatesRes.data.data[0];
    assert.ok(firstInmate.inmate_id);
    assert.ok(firstInmate.inmate_number);
    assert.ok(firstInmate.full_name);
    assert.ok(firstInmate.prison_name);

    const searchInmRes = await medClient.get(`/api/medical/inmates?search=${encodeURIComponent(firstInmate.inmate_number)}`);
    assert.strictEqual(searchInmRes.status, 200);
    assert.ok(searchInmRes.data.data.some((i) => i.inmate_id === firstInmate.inmate_id));

    // List records with pagination & filters
    const listRes = await medClient.get('/api/medical/records?page=1&limit=10');
    assert.strictEqual(listRes.status, 200);
    assert.ok(listRes.data.data.length >= 4);
    assert.ok(listRes.data.pagination);

    // Create record with empty optional next_checkup_date -> should succeed & save NULL cleanly
    const createRes = await medClient.post('/api/medical/records', {
      inmate_id: 'INM001',
      blood_group: 'O+',
      allergies: 'Latex, Codeine',
      medical_conditions: 'Mild Hypertension',
      medical_history: 'No prior cardiac hospitalizations',
      diagnosis: 'Controlled hypertension, no target organ damage',
      checkup_details: 'BP 128/80 mmHg, HR 72 bpm',
      treatment_details: 'Oral lifestyle and salt restriction',
      current_medications: 'Amlodipine 5mg daily',
      status: 'ACTIVE',
      last_checkup_date: '2026-11-20',
      next_checkup_date: ''
    });
    assert.strictEqual(createRes.status, 201);
    createdRecordId = createRes.data.data.medical_record_id;
    assert.ok(createdRecordId.startsWith('MED'));

    // Reject nonexistent or invalid inmate
    const badInmateRes = await medClient.post('/api/medical/records', {
      inmate_id: 'INM99999',
      diagnosis: 'Should fail cleanly'
    });
    assert.strictEqual(badInmateRes.status, 404);

    // View record details
    const detailRes = await medClient.get(`/api/medical/records/${createdRecordId}`);
    assert.strictEqual(detailRes.status, 200);
    assert.strictEqual(detailRes.data.data.medical_record_id, createdRecordId);
    assert.strictEqual(detailRes.data.data.inmate_id, 'INM001');
    assert.ok(detailRes.data.data.prison_name);

    // Update record including clearing next_checkup_date safely via ''
    const updateRes = await medClient.put(`/api/medical/records/${createdRecordId}`, {
      allergies: 'Latex, Codeine, Peanuts',
      medical_notes: 'Patient advised to report any dizzy spells',
      next_checkup_date: ''
    });
    assert.strictEqual(updateRes.status, 200);
    assert.ok(updateRes.data.data.allergies.includes('Peanuts'));
    assert.strictEqual(updateRes.data.data.next_checkup_date, null);

    // Archive & Reactivate (status-based safe deactivation)
    const archiveRes = await medClient.patch(`/api/medical/records/${createdRecordId}/status`, {
      status: 'ARCHIVED',
      reason: 'E2E test archive check'
    });
    assert.strictEqual(archiveRes.status, 200);
    assert.strictEqual(archiveRes.data.data.status, 'ARCHIVED');

    const restoreRes = await medClient.patch(`/api/medical/records/${createdRecordId}/status`, {
      status: 'ACTIVE',
      reason: 'E2E test restore check'
    });
    assert.strictEqual(restoreRes.status, 200);
    assert.strictEqual(restoreRes.data.data.status, 'ACTIVE');
  });

  await t.test('10. Health Assessments Operations (Safely Removed)', { skip: 'Entity medical_assessment removed per prompt' }, async () => {
    const listRes = await medClient.get('/api/medical/assessments');
    assert.strictEqual(listRes.status, 200);
  });

  await t.test('11. Inmate Chronological Medical History Aggregation', async () => {
    const res = await medClient.get('/api/medical/history/INM001');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.inmate);
    assert.ok(Array.isArray(res.data.data.records));
    assert.ok(res.data.data.records.length >= 1, 'Inmate medical records timeline must include saved records');
    assert.ok(Array.isArray(res.data.data.assessments));
    assert.ok(Array.isArray(res.data.data.treatments));
    assert.ok(res.data.data.treatments.length >= 1, 'Documented treatment plans must appear in history treatments');
    assert.ok(Array.isArray(res.data.data.medications));
    assert.ok(Array.isArray(res.data.data.appointments));
    assert.ok(Array.isArray(res.data.data.emergencies));
    assert.ok(Array.isArray(res.data.data.referrals));
  });

  await t.test('12. Appointment Scheduling & Management (Safely Removed)', { skip: 'Entity medical_appointment removed per prompt' }, async () => {});

  await t.test('13. Medication Prescription & Administration Logging (Safely Removed)', { skip: 'Entity medical_medication removed per prompt' }, async () => {});

  await t.test('14. Treatment Planning & Progress Updates (Safely Removed)', { skip: 'Entity medical_treatment removed per prompt' }, async () => {});

  await t.test('15. Emergency Medical Triage Logging (Safely Removed)', { skip: 'Entity medical_emergency removed per prompt' }, async () => {});

  await t.test('16. External Hospital Referrals Tracking (Safely Removed)', { skip: 'Entity medical_referral removed per prompt' }, async () => {});

  await t.test('17. Clinical Reports Generation & Date Filtering', async () => {
    const res = await medClient.get('/api/medical/reports?reportType=TREATMENTS&startDate=2026-01-01&endDate=2026-12-31');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.summary);
    assert.ok(Array.isArray(res.data.data.data));
    assert.ok(res.data.data.data.length >= 1, 'Clinical reports must return actual database rows');

    const catalogRes = await medClient.get('/api/reports/types');
    assert.strictEqual(catalogRes.status, 200);
    assert.ok(Array.isArray(catalogRes.data.data.types));
    assert.ok(catalogRes.data.data.types.some((tItem) => tItem.value === 'MEDICAL_RECORDS'));
  });

  await t.test('18. Medical Notifications & Mark Read (Safely Removed)', { skip: 'Entity medical_notifications removed per prompt' }, async () => {});
});
