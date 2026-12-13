'use strict';

require('dotenv').config();
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const argon2 = require('argon2');
const otplib = require('otplib');

const app = require('../src/app');
const pool = require('../src/config/database');
const { ARGON2_CONFIG } = require('../src/config/security');
const { generateTotpSetup } = require('../src/services/twoFactorService');
const { generateNextCode } = require('../src/services/idGeneratorService');

function getTotpCode(secret) {
  return typeof otplib.generateSync === 'function'
    ? otplib.generateSync({ secret })
    : otplib.authenticator.generate(secret);
}

class Client {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = [];
    this.csrfToken = null;
  }

  async request(method, pathUrl, body = null) {
    const headers = {
      'X-Requested-With': 'XMLHttpRequest',
      'Origin': 'http://localhost:5173'
    };
    if (body) headers['Content-Type'] = 'application/json';
    if (this.cookies.length) headers.Cookie = this.cookies.join('; ');
    if (this.csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const res = await fetch(`${this.baseUrl}${pathUrl}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });

    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const sc of setCookies) {
      const part = sc.split(';')[0];
      const [name] = part.split('=');
      this.cookies = this.cookies.filter(c => !c.startsWith(`${name}=`));
      this.cookies.push(part);
    }

    const csrfHdr = res.headers.get('x-csrf-token');
    if (csrfHdr) this.csrfToken = csrfHdr;

    let data = null;
    try {
      data = await res.json();
    } catch (_) {}
    return { status: res.status, data };
  }
}

describe('Unified Visit Booking, Visitor Identity Verification & Pass E2E Tests', () => {
  let server;
  let baseUrl;
  let officerClient;
  let legalClient;

  const suf = Date.now().toString().slice(-6);
  const newVisitorNic = `1993${suf}12`.slice(0, 12);
  const rejectedVisitorPassport = `P${suf}88`;
  const createdVisitorIds = [];
  const createdVisitIds = [];
  const createdStaffIds = [];
  const createdUserIds = [];

  let visitorId1;
  let visitorNumber1;
  let visitId1;
  let passNumber1;
  let visitId2;
  let passNumber2;
  let pendingVisitId;
  let pastVisitId;

  before(async () => {
    server = http.createServer(app);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    const passwordHash = await argon2.hash('VisitTest#2026', ARGON2_CONFIG);

    const offStaffId = await generateNextCode('STAFF', pool);
    createdStaffIds.push(offStaffId);
    await pool.execute(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, ?, 'Visitor Test Officer', ?, '1990-05-05', 'MALE', 'Prison Officer', 'Custody', 'PRN001', '0771110001', ?, '2024-01-01', 'ACTIVE')`,
      [offStaffId, `VST-STF-${suf}`, `90${suf}11`, `vstoff_${suf}@jail.gov.lk`]
    );
    const offTotp = await generateTotpSetup(`vstoff_${suf}`);
    const offUserId = await generateNextCode('USER_ACCOUNT', pool);
    createdUserIds.push(offUserId);
    await pool.execute(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, two_factor_secret_encrypted, account_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'PRISON_OFFICER', 1, ?, 'ACTIVE', NOW(), NOW())`,
      [offUserId, offStaffId, `vstoff_${suf}`, passwordHash, offTotp.encryptedSecret]
    );

    const legStaffId = await generateNextCode('STAFF', pool);
    createdStaffIds.push(legStaffId);
    await pool.execute(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, ?, 'Visitor Test Legal', ?, '1991-06-06', 'FEMALE', 'Legal Officer', 'Legal', 'PRN001', '0771110002', ?, '2024-01-01', 'ACTIVE')`,
      [legStaffId, `VST-LEG-${suf}`, `91${suf}22`, `vstleg_${suf}@jail.gov.lk`]
    );
    const legTotp = await generateTotpSetup(`vstleg_${suf}`);
    const legUserId = await generateNextCode('USER_ACCOUNT', pool);
    createdUserIds.push(legUserId);
    await pool.execute(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, two_factor_secret_encrypted, account_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'LEGAL_OFFICER', 1, ?, 'ACTIVE', NOW(), NOW())`,
      [legUserId, legStaffId, `vstleg_${suf}`, passwordHash, legTotp.encryptedSecret]
    );

    officerClient = new Client(baseUrl);
    await officerClient.request('GET', '/api/auth/csrf');
    const lr = await officerClient.request('POST', '/api/auth/login', {
      username: `vstoff_${suf}`,
      password: 'VisitTest#2026'
    });
    assert.strictEqual(lr.status, 200);
    const mr = await officerClient.request('POST', '/api/auth/mfa/verify', {
      code: getTotpCode(offTotp.secret),
      isRecoveryCode: false
    });
    assert.strictEqual(mr.status, 200);
    await officerClient.request('GET', '/api/auth/csrf');

    legalClient = new Client(baseUrl);
    await legalClient.request('GET', '/api/auth/csrf');
    await legalClient.request('POST', '/api/auth/login', {
      username: `vstleg_${suf}`,
      password: 'VisitTest#2026'
    });
    await legalClient.request('POST', '/api/auth/mfa/verify', {
      code: getTotpCode(legTotp.secret),
      isRecoveryCode: false
    });
  });

  after(async () => {
    try {
      if (createdVisitIds.length) {
        await pool.query(`DELETE FROM visit WHERE visit_id IN (${createdVisitIds.map(() => '?').join(',')})`, createdVisitIds);
      }
      if (createdVisitorIds.length) {
        await pool.query(`DELETE FROM visitor WHERE visitor_id IN (${createdVisitorIds.map(() => '?').join(',')})`, createdVisitorIds);
      }
      if (createdUserIds.length) {
        await pool.query(`DELETE FROM audit_logs WHERE user_id IN (${createdUserIds.map(() => '?').join(',')})`, createdUserIds);
        await pool.query(`DELETE FROM useraccount WHERE user_id IN (${createdUserIds.map(() => '?').join(',')})`, createdUserIds);
      }
      if (createdStaffIds.length) {
        await pool.query(`DELETE FROM staff WHERE staff_id IN (${createdStaffIds.map(() => '?').join(',')})`, createdStaffIds);
      }
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      const { sessionStore } = require('../src/config/session');
      if (sessionStore && sessionStore.close) {
        await sessionStore.close();
      }
      await pool.end();
    }
  });

  test('1. Single Visit Booking creates new visitor (PENDING verification) + visit + pass atomically', async () => {
    const res = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Amali Jayawardena',
      identification_type: 'NIC',
      identification_number: newVisitorNic,
      address: 'No. 24, Ward Place, Colombo 07',
      phone: '+94 77 555 1234',
      relationship_to_inmate: 'Spouse',
      prison_id: 'PRN001',
      inmate_id: 'INM001',
      visit_type: 'Family Visit',
      visit_date: '2026-12-18',
      visit_time: '10:30'
    });

    assert.strictEqual(res.status, 201, JSON.stringify(res.data));
    const d = res.data.data;
    assert.strictEqual(d.visitor_reused, false);
    assert.strictEqual(d.visitor_verification_status, 'PENDING');
    assert.strictEqual(d.visitor_status, 'ACTIVE');
    assert.strictEqual(d.visit_status, 'APPROVED');
    assert.strictEqual(d.recorded_by, null);
    assert.ok(d.visitor_pass_number.startsWith('PASS-WEL-'));

    visitorId1 = d.visitor_id;
    visitorNumber1 = d.visitor_number;
    visitId1 = d.visit_id;
    passNumber1 = d.visitor_pass_number;
    createdVisitorIds.push(visitorId1);
    createdVisitIds.push(visitId1);

    // Check-in MUST fail while visitor verification is PENDING
    const pendingCheckIn = await officerClient.request('PATCH', `/api/officer/visits/${visitId1}/check-in`);
    assert.strictEqual(pendingCheckIn.status, 400);
    assert.match(pendingCheckIn.data.message, /PENDING/i);
  });

  test('2. Real-World Verification Rules: require inspection flags for VERIFIED, past date for EXPIRED, block REJECTED/EXPIRED check-in', async () => {
    // Cannot mark VERIFIED without document_inspected + details_matched
    const unconfirmedVerify = await officerClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'VERIFIED'
    });
    assert.strictEqual(unconfirmedVerify.status, 400);

    const partialVerify = await officerClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'VERIFIED',
      document_inspected: true,
      details_matched: false
    });
    assert.strictEqual(partialVerify.status, 400);

    // Cannot mark EXPIRED without valid past document_expiry_date
    const badExpired = await officerClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'EXPIRED',
      document_expiry_date: '2099-01-01'
    });
    assert.strictEqual(badExpired.status, 400);

    // Mark EXPIRED with confirmed past expiry date -> blocks check-in
    const markExpired = await officerClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'EXPIRED',
      document_expiry_date: '2023-05-01'
    });
    assert.strictEqual(markExpired.status, 200);
    assert.strictEqual(markExpired.data.data.verification_status, 'EXPIRED');

    const expiredCheckIn = await officerClient.request('PATCH', `/api/officer/visits/${visitId1}/check-in`);
    assert.strictEqual(expiredCheckIn.status, 400);
    assert.match(expiredCheckIn.data.message, /EXPIRED/i);

    // Keep as PENDING -> blocks check-in
    const keepPending = await officerClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'PENDING'
    });
    assert.strictEqual(keepPending.status, 200);
    assert.strictEqual(keepPending.data.data.verification_status, 'PENDING');

    // Mark VERIFIED with both inspection confirmations
    const verifyOk = await officerClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'VERIFIED',
      document_inspected: true,
      details_matched: true
    });
    assert.strictEqual(verifyOk.status, 200);
    assert.strictEqual(verifyOk.data.data.verification_status, 'VERIFIED');

    // Verify REJECTED workflow on a separate visitor
    const rejBook = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Kasun Discrepancy',
      identification_type: 'Passport',
      identification_number: rejectedVisitorPassport,
      relationship_to_inmate: 'Friend',
      prison_id: 'PRN001',
      inmate_id: 'INM002',
      visit_type: 'Official Visit',
      visit_date: '2026-12-19',
      visit_time: '09:30'
    });
    assert.strictEqual(rejBook.status, 201);
    const rejVisId = rejBook.data.data.visitor_id;
    const rejVstId = rejBook.data.data.visit_id;
    createdVisitorIds.push(rejVisId);
    createdVisitIds.push(rejVstId);

    const rejRes = await officerClient.request('PATCH', `/api/officer/visitors/${rejVisId}/verification`, {
      verification_status: 'REJECTED'
    });
    assert.strictEqual(rejRes.status, 200);
    assert.strictEqual(rejRes.data.data.verification_status, 'REJECTED');

    const rejCheckIn = await officerClient.request('PATCH', `/api/officer/visits/${rejVstId}/check-in`);
    assert.strictEqual(rejCheckIn.status, 400);
    assert.match(rejCheckIn.data.message, /REJECTED/i);
  });

  test('3. Returning visitor preserves VERIFIED when consistent & resets to PENDING on name discrepancy', async () => {
    const res2 = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Amali Jayawardena',
      identification_type: 'NIC',
      identification_number: newVisitorNic,
      address: 'No. 88, Reid Avenue, Colombo 07',
      phone: '+94 77 555 9999',
      relationship_to_inmate: 'Spouse',
      prison_id: 'PRN004',
      inmate_id: 'INM009',
      visit_type: 'Legal Consultation',
      visit_date: '2026-12-20',
      visit_time: '14:00'
    });

    assert.strictEqual(res2.status, 201, JSON.stringify(res2.data));
    const d2 = res2.data.data;
    visitId2 = d2.visit_id;
    passNumber2 = d2.visitor_pass_number;
    createdVisitIds.push(visitId2);

    assert.strictEqual(d2.visitor_reused, true);
    assert.strictEqual(d2.visitor_id, visitorId1);
    assert.strictEqual(d2.visitor_number, visitorNumber1);
    assert.strictEqual(d2.visitor_verification_status, 'VERIFIED', 'Consistent returning visitor keeps VERIFIED');
    assert.ok(passNumber2.startsWith('PASS-MAH-'));

    // Now test name discrepancy on returning visitor -> requires re-verification (PENDING)
    const discrepancyRes = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Amali Perera Different Name',
      identification_type: 'NIC',
      identification_number: newVisitorNic,
      relationship_to_inmate: 'Spouse',
      prison_id: 'PRN001',
      inmate_id: 'INM002',
      visit_type: 'Family Visit',
      visit_date: '2026-12-21',
      visit_time: '11:00'
    });
    assert.strictEqual(discrepancyRes.status, 201);
    createdVisitIds.push(discrepancyRes.data.data.visit_id);
    assert.strictEqual(discrepancyRes.data.data.visitor_verification_status, 'PENDING');

    // Re-verify visitorId1 with inspection before check-in tests
    await officerClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'VERIFIED',
      document_inspected: true,
      details_matched: true
    });
  });

  test('4. Rollback & Validation: prison mismatch, invalid ID, duplicate booking, past visit_date check-in', async () => {
    const orphanNic = `1995${suf}88`.slice(0, 12);

    const mismatchRes = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Orphan Check Person',
      identification_type: 'NIC',
      identification_number: orphanNic,
      phone: '0770001111',
      relationship_to_inmate: 'Friend',
      prison_id: 'PRN002',
      inmate_id: 'INM001',
      visit_type: 'Family Visit',
      visit_date: '2026-12-22',
      visit_time: '09:30'
    });
    assert.strictEqual(mismatchRes.status, 400);

    const [[orphanCheck]] = await pool.query(
      'SELECT COUNT(*) AS cnt FROM visitor WHERE identification_number = ?',
      [orphanNic]
    );
    assert.strictEqual(Number(orphanCheck.cnt), 0);

    const dupRes = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Amali Perera Different Name',
      identification_type: 'NIC',
      identification_number: newVisitorNic,
      relationship_to_inmate: 'Spouse',
      prison_id: 'PRN001',
      inmate_id: 'INM001',
      visit_type: 'Family Visit',
      visit_date: '2026-12-18',
      visit_time: '10:30'
    });
    assert.strictEqual(dupRes.status, 409);

    // Past visit_date booking cannot be checked in
    const pastRes = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Amali Perera Different Name',
      identification_type: 'NIC',
      identification_number: newVisitorNic,
      relationship_to_inmate: 'Spouse',
      prison_id: 'PRN001',
      inmate_id: 'INM003',
      visit_type: 'Family Visit',
      visit_date: '2025-01-10',
      visit_time: '10:00'
    });
    assert.strictEqual(pastRes.status, 201);
    pastVisitId = pastRes.data.data.visit_id;
    createdVisitIds.push(pastVisitId);

    const pastCheckIn = await officerClient.request('PATCH', `/api/officer/visits/${pastVisitId}/check-in`);
    assert.strictEqual(pastCheckIn.status, 400);
    assert.match(pastCheckIn.data.message, /passed/i);
  });

  test('5. Check-In & Check-Out with VERIFIED ID, Pass Retrieval & RBAC Boundaries', async () => {
    const passRes = await officerClient.request('GET', `/api/officer/visits/${visitId1}/pass`);
    assert.strictEqual(passRes.status, 200);
    assert.strictEqual(passRes.data.data.visitor_pass_number, passNumber1);
    assert.strictEqual(passRes.data.data.visitor_verification_status, 'VERIFIED');

    // Early check-out rejected
    const earlyOut = await officerClient.request('PATCH', `/api/officer/visits/${visitId1}/check-out`);
    assert.strictEqual(earlyOut.status, 400);

    // Verified check-in succeeds
    const inRes = await officerClient.request('PATCH', `/api/officer/visits/${visitId1}/check-in`);
    assert.strictEqual(inRes.status, 200);
    assert.strictEqual(inRes.data.data.visit_status, 'CHECKED_IN');
    assert.ok(inRes.data.data.check_in_time);

    // Duplicate check-in prevented
    const dupIn = await officerClient.request('PATCH', `/api/officer/visits/${visitId1}/check-in`);
    assert.strictEqual(dupIn.status, 409);

    // Check-out succeeds
    const outRes = await officerClient.request('PATCH', `/api/officer/visits/${visitId1}/check-out`);
    assert.strictEqual(outRes.status, 200);
    assert.strictEqual(outRes.data.data.visit_status, 'COMPLETED');
    assert.ok(outRes.data.data.check_out_time);

    // Pending booking cannot check in even when visitor is VERIFIED
    const pRes = await officerClient.request('POST', '/api/officer/visits', {
      full_name: 'Amali Perera Different Name',
      identification_type: 'NIC',
      identification_number: newVisitorNic,
      relationship_to_inmate: 'Spouse',
      prison_id: 'PRN001',
      inmate_id: 'INM002',
      visit_type: 'Official Visit',
      visit_date: '2026-12-25',
      visit_time: '15:00',
      visit_status: 'PENDING'
    });
    assert.strictEqual(pRes.status, 201);
    pendingVisitId = pRes.data.data.visit_id;
    createdVisitIds.push(pendingVisitId);

    const pendingIn = await officerClient.request('PATCH', `/api/officer/visits/${pendingVisitId}/check-in`);
    assert.strictEqual(pendingIn.status, 400);

    // RBAC on verification endpoint
    const legVerify = await legalClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'VERIFIED',
      document_inspected: true,
      details_matched: true
    });
    assert.strictEqual(legVerify.status, 403);

    const anonClient = new Client(baseUrl);
    await anonClient.request('GET', '/api/auth/csrf');
    const anonVerify = await anonClient.request('PATCH', `/api/officer/visitors/${visitorId1}/verification`, {
      verification_status: 'PENDING'
    });
    assert.strictEqual(anonVerify.status, 401);
  });
});
