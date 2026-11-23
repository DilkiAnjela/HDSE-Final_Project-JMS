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
      await pool.query('DELETE FROM medical_assessment WHERE assessed_by IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM medical_appointment WHERE medical_officer_id IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM medical_medication WHERE prescribed_by IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM medical_treatment WHERE medical_officer_id IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM medical_emergency WHERE reported_by IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM medical_referral WHERE referred_by IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM medicalrecord WHERE assigned_medical_officer_id IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
      await pool.query('DELETE FROM medical_notifications WHERE staff_id IN (SELECT staff_id FROM staff WHERE staff_number = ?)', [TEST_MED_STAFF_NUM]);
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
  const adminHash = await argon2.hash('AdminSecure#2026', ARGON2_CONFIG);
  const [admStaffRes] = await pool.query(
    `INSERT INTO staff (staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
     VALUES (?, 'Test Admin Medical', ?, '1985-01-01', 'OTHER', 'System Administrator', 'IT & Security', 1, '+94770001122', 'adm.med@jail.gov.lk', '2023-01-01', 'ACTIVE')`,
    [TEST_ADMIN_STAFF_NUM, TEST_ADMIN_NIC]
  );
  adminStaffId = admStaffRes.insertId;

  const [admUserRes] = await pool.query(
    `INSERT INTO useraccount (staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at)
     VALUES (?, ?, ?, 'SYSTEM_ADMIN', 0, 'ACTIVE', NOW())`,
    [adminStaffId, TEST_ADMIN_USERNAME, adminHash]
  );
  adminUserId = admUserRes.insertId;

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
    const [staffRes] = await pool.query(
      `INSERT INTO staff (staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, 'Dr. Ruwan Test Wickramasinghe', ?, '1987-04-12', 'MALE', 'Medical Officer', 'Medical', 1, '+94778899001', ?, '2026-01-15', 'ACTIVE')`,
      [TEST_MED_STAFF_NUM, TEST_MED_NIC, TEST_MED_EMAIL]
    );
    medStaffId = staffRes.insertId;

    const [userRes] = await pool.query(
      `INSERT INTO useraccount (staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at, updated_at)
       VALUES (?, ?, NULL, 'MEDICAL_OFFICER', 0, 'PENDING_ACTIVATION', NOW(), NOW())`,
      [medStaffId, TEST_MED_USERNAME]
    );
    medUserId = userRes.insertId;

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

    await pool.query(
      `INSERT INTO account_activation_tokens (user_id, token_hash, expires_at, is_used, created_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), 0, NOW())`,
      [medUserId, tokenHash]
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

  await t.test('9. Prisoner Medical Records CRUD Operations', async () => {
    // List records
    const listRes = await medClient.get('/api/medical/records');
    assert.strictEqual(listRes.status, 200);
    assert.ok(listRes.data.data.length >= 4);

    // Create record
    const createRes = await medClient.post('/api/medical/records', {
      inmate_id: 1,
      blood_group: 'O+',
      allergies: 'Latex, Codeine',
      medical_conditions: 'Mild Hypertension',
      diagnosis: 'Controlled hypertension, no target organ damage',
      treatment_details: 'Oral lifestyle and salt restriction',
      status: 'ACTIVE',
      last_checkup_date: '2026-11-20',
      next_checkup_date: '2026-12-20'
    });
    assert.strictEqual(createRes.status, 201);
    createdRecordId = createRes.data.data.medical_record_id;

    // Update record
    const updateRes = await medClient.put(`/api/medical/records/${createdRecordId}`, {
      allergies: 'Latex, Codeine, Peanuts',
      medical_notes: 'Patient advised to report any dizzy spells'
    });
    assert.strictEqual(updateRes.status, 200);
    assert.ok(updateRes.data.data.allergies.includes('Peanuts'));
  });

  await t.test('10. Health Assessments Operations', async () => {
    const createRes = await medClient.post('/api/medical/assessments', {
      inmate_id: 1,
      assessment_date: '2026-11-23',
      general_observations: 'Inmate ambulatory and fully coherent.',
      clinical_history: 'Hypertension diagnosed 2021.',
      examination_findings: 'BP 128/82 mmHg, Pulse 70 bpm, heart sounds S1 S2 normal.',
      assessment_summary: 'Physically fit for general custodial accommodation.',
      recommended_followup: 'Quarterly clinic review',
      next_review_date: '2027-02-23'
    });
    assert.strictEqual(createRes.status, 201);
    assert.strictEqual(createRes.data.success, true);

    const listRes = await medClient.get('/api/medical/assessments');
    assert.strictEqual(listRes.status, 200);
    assert.ok(listRes.data.data.length >= 1);
  });

  await t.test('11. Inmate Chronological Medical History Aggregation', async () => {
    const res = await medClient.get('/api/medical/history/1');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.inmate);
    assert.ok(Array.isArray(res.data.data.assessments));
    assert.ok(Array.isArray(res.data.data.treatments));
    assert.ok(Array.isArray(res.data.data.medications));
    assert.ok(Array.isArray(res.data.data.appointments));
    assert.ok(Array.isArray(res.data.data.emergencies));
    assert.ok(Array.isArray(res.data.data.referrals));
  });

  await t.test('12. Appointment Scheduling & Management', async () => {
    const schedRes = await medClient.post('/api/medical/appointments', {
      inmate_id: 1,
      appointment_date: '2026-11-25',
      appointment_time: '14:30:00',
      appointment_type: 'SPECIALIST_CONSULT',
      notes: 'Ophthalmology review'
    });
    assert.strictEqual(schedRes.status, 201);
    createdAppointmentId = schedRes.data.data.appointment_id;

    // Update appointment
    const updateRes = await medClient.put(`/api/medical/appointments/${createdAppointmentId}`, {
      status: 'COMPLETED',
      notes: 'Consultation conducted successfully. Clear fundus.'
    });
    assert.strictEqual(updateRes.status, 200);
    assert.strictEqual(updateRes.data.data.status, 'COMPLETED');
  });

  await t.test('13. Medication Prescription & Administration Logging', async () => {
    const rxRes = await medClient.post('/api/medical/medications', {
      inmate_id: 1,
      medication_name: 'Atorvastatin',
      dosage: '10mg',
      frequency: 'Once daily at night',
      start_date: '2026-11-23',
      status: 'ACTIVE',
      review_date: '2026-12-23',
      remarks: 'Lipid profile management'
    });
    assert.strictEqual(rxRes.status, 201);
    createdMedicationId = rxRes.data.data.medication_id;

    // Update & log administration
    const updateRes = await medClient.put(`/api/medical/medications/${createdMedicationId}`, {
      administration_log: 'Administered 10mg dose at 20:00 by dispensary nurse.'
    });
    assert.strictEqual(updateRes.status, 200);
    assert.ok(updateRes.data.data.administration_log.includes('dispensary nurse'));
  });

  await t.test('14. Treatment Planning & Progress Updates', async () => {
    const trtRes = await medClient.post('/api/medical/treatments', {
      inmate_id: 1,
      treatment_category: 'CHRONIC_CARE',
      diagnosis: 'Dyslipidemia and borderline elevated fasting glucose',
      start_date: '2026-11-23',
      status: 'IN_PROGRESS',
      follow_up_date: '2026-12-23',
      treatment_notes: 'Statin therapy initiated.'
    });
    assert.strictEqual(trtRes.status, 201);
    createdTreatmentId = trtRes.data.data.treatment_id;

    const updateRes = await medClient.put(`/api/medical/treatments/${createdTreatmentId}`, {
      progress_updates: 'Patient tolerating medication with no myalgia.'
    });
    assert.strictEqual(updateRes.status, 200);
    assert.ok(updateRes.data.data.progress_updates.includes('no myalgia'));
  });

  await t.test('15. Emergency Medical Triage Logging', async () => {
    const emgRes = await medClient.post('/api/medical/emergencies', {
      inmate_id: 2,
      location: 'Block C Dining Hall',
      emergency_category: 'RESPIRATORY',
      priority: 'HIGH',
      status: 'REPORTED',
      initial_assessment: 'Acute dyspnea and wheezing',
      treatment_provided: 'Nebulized salbutamol 2.5mg'
    });
    assert.strictEqual(emgRes.status, 201);
    createdEmergencyId = emgRes.data.data.emergency_id;

    // Update triage
    const updateRes = await medClient.put(`/api/medical/emergencies/${createdEmergencyId}`, {
      status: 'UNDER_TREATMENT',
      resolution_notes: 'Bronchospasm relieved. Continuous observation in infirmary.'
    });
    assert.strictEqual(updateRes.status, 200);
    assert.strictEqual(updateRes.data.data.status, 'UNDER_TREATMENT');
  });

  await t.test('16. External Hospital Referrals Tracking', async () => {
    const refRes = await medClient.post('/api/medical/referrals', {
      inmate_id: 2,
      hospital_name: 'National Hospital of Sri Lanka (NHSL)',
      referral_date: '2026-11-23',
      appointment_date: '2026-11-27',
      reason_for_referral: 'Pulmonology consult and pulmonary function testing',
      status: 'PENDING',
      follow_up_requirements: 'Armed escort detail'
    });
    assert.strictEqual(refRes.status, 201);
    createdReferralId = refRes.data.data.referral_id;

    const updateRes = await medClient.put(`/api/medical/referrals/${createdReferralId}`, {
      status: 'APPROVED',
      follow_up_requirements: 'Armed escort vehicle assigned.'
    });
    assert.strictEqual(updateRes.status, 200);
    assert.strictEqual(updateRes.data.data.status, 'APPROVED');
  });

  await t.test('17. Clinical Reports Generation & Date Filtering', async () => {
    const res = await medClient.get('/api/medical/reports?reportType=APPOINTMENTS&startDate=2026-01-01&endDate=2026-12-31');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.summary);
    assert.ok(Array.isArray(res.data.data.data));
  });

  await t.test('18. Medical Notifications & Mark Read', async () => {
    const notifsRes = await medClient.get('/api/medical/notifications');
    assert.strictEqual(notifsRes.status, 200);
    assert.ok(notifsRes.data.data.length > 0);
    notificationId = notifsRes.data.data[0].notification_id;

    const markReadRes = await medClient.patch(`/api/medical/notifications/${notificationId}/read`);
    assert.strictEqual(markReadRes.status, 200);
    assert.strictEqual(markReadRes.data.success, true);
  });
});
