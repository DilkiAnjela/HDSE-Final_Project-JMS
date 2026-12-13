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

async function provisionAndLogin({ baseUrl, staffIdList, userIdList, username, staffNum, nic, email, prisonId, role, passwordHash }) {
  const staffId = await generateNextCode('STAFF', pool);
  staffIdList.push(staffId);
  await pool.execute(
    `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
     VALUES (?, ?, ?, ?, '1990-01-01', 'MALE', 'Prison Officer', 'Custody', ?, '0772220000', ?, '2024-01-01', 'ACTIVE')`,
    [staffId, staffNum, `Test ${username}`, nic, prisonId, email]
  );

  const totp = await generateTotpSetup(username);
  const userId = await generateNextCode('USER_ACCOUNT', pool);
  userIdList.push(userId);
  await pool.execute(
    `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, two_factor_secret_encrypted, account_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, 'ACTIVE', NOW(), NOW())`,
    [userId, staffId, username, passwordHash, role, totp.encryptedSecret]
  );

  const client = new Client(baseUrl);
  await client.request('GET', '/api/auth/csrf');
  const lr = await client.request('POST', '/api/auth/login', { username, password: 'TransferTest#2026' });
  assert.strictEqual(lr.status, 200);
  const mr = await client.request('POST', '/api/auth/mfa/verify', {
    code: getTotpCode(totp.secret),
    isRecoveryCode: false
  });
  assert.strictEqual(mr.status, 200);
  await client.request('GET', '/api/auth/csrf');

  return { client, staffId, userId };
}

describe('Prison Transfer Management E2E Workflow & Prison-Scope RBAC Tests', () => {
  let server;
  let baseUrl;
  let prn1Officer;
  let prn2Officer;
  let prn3Officer;
  let legalOfficer;

  const suf = Date.now().toString().slice(-6);
  const createdStaffIds = [];
  const createdUserIds = [];
  const createdInmateIds = [];
  const createdCellIds = [];
  const createdAssignIds = [];
  const createdTransferIds = [];

  let testInmateId;
  let testInmateNumber;
  let testInmateCancelId;
  let testCellId;
  let testAssignId;
  let transferIdMain;
  let transferRefMain;
  let transferIdCancel;

  before(async () => {
    server = http.createServer(app);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    const passwordHash = await argon2.hash('TransferTest#2026', ARGON2_CONFIG);

    prn1Officer = await provisionAndLogin({
      baseUrl,
      staffIdList: createdStaffIds,
      userIdList: createdUserIds,
      username: `trf_p1_${suf}`,
      staffNum: `TRFP1-${suf}`,
      nic: `88${suf}11`,
      email: `trfp1_${suf}@jail.gov.lk`,
      prisonId: 'PRN001',
      role: 'PRISON_OFFICER',
      passwordHash
    });

    prn2Officer = await provisionAndLogin({
      baseUrl,
      staffIdList: createdStaffIds,
      userIdList: createdUserIds,
      username: `trf_p2_${suf}`,
      staffNum: `TRFP2-${suf}`,
      nic: `88${suf}22`,
      email: `trfp2_${suf}@jail.gov.lk`,
      prisonId: 'PRN002',
      role: 'PRISON_OFFICER',
      passwordHash
    });

    prn3Officer = await provisionAndLogin({
      baseUrl,
      staffIdList: createdStaffIds,
      userIdList: createdUserIds,
      username: `trf_p3_${suf}`,
      staffNum: `TRFP3-${suf}`,
      nic: `88${suf}33`,
      email: `trfp3_${suf}@jail.gov.lk`,
      prisonId: 'PRN003',
      role: 'PRISON_OFFICER',
      passwordHash
    });

    legalOfficer = await provisionAndLogin({
      baseUrl,
      staffIdList: createdStaffIds,
      userIdList: createdUserIds,
      username: `trf_leg_${suf}`,
      staffNum: `TRFLEG-${suf}`,
      nic: `88${suf}44`,
      email: `trfleg_${suf}@jail.gov.lk`,
      prisonId: 'PRN001',
      role: 'LEGAL_OFFICER',
      passwordHash
    });

    // Create a 1-capacity cell marked FULL + active cell assignment at PRN001 for testInmateId
    testCellId = await generateNextCode('CELL', pool);
    createdCellIds.push(testCellId);
    await pool.execute(
      `INSERT INTO cell (cell_id, prison_id, block, floor, cell_number, cell_type, capacity, security_level, status, remarks)
       VALUES (?, 'PRN001', 'Z-TEST', 1, ?, 'General Standard', 1, 'MEDIUM', 'FULL', 'Transfer test cell')`,
      [testCellId, `Z-${suf.slice(-3)}`]
    );

    testInmateId = await generateNextCode('INMATE', pool);
    createdInmateIds.push(testInmateId);
    testInmateNumber = `INM-TRF-${suf}`;
    await pool.execute(
      `INSERT INTO inmate (inmate_id, inmate_number, first_name, last_name, full_name, NIC, date_of_birth, gender, nationality, admission_date, prison_id, cell_id, legal_status, inmate_status)
       VALUES (?, ?, 'Nadeesha', 'Fernando', 'Nadeesha Fernando', ?, '1992-07-10', 'MALE', 'Sri Lankan', CURDATE(), 'PRN001', ?, 'CONVICTED', 'ACTIVE')`,
      [testInmateId, testInmateNumber, `92${suf}55`, testCellId]
    );

    testAssignId = await generateNextCode('CELL_ASSIGNMENT', pool);
    createdAssignIds.push(testAssignId);
    await pool.execute(
      `INSERT INTO cell_assignment (assignment_id, inmate_id, cell_id, assigned_date, assigned_by, status, remarks)
       VALUES (?, ?, ?, CURDATE(), ?, 'ACTIVE', 'Test occupancy')`,
      [testAssignId, testInmateId, testCellId, prn1Officer.staffId]
    );

    // Second test inmate for cancel workflow
    testInmateCancelId = await generateNextCode('INMATE', pool);
    createdInmateIds.push(testInmateCancelId);
    await pool.execute(
      `INSERT INTO inmate (inmate_id, inmate_number, first_name, last_name, full_name, NIC, date_of_birth, gender, nationality, admission_date, prison_id, cell_id, legal_status, inmate_status)
       VALUES (?, ?, 'Saman', 'Kumara', 'Saman Kumara', ?, '1991-03-15', 'MALE', 'Sri Lankan', CURDATE(), 'PRN001', NULL, 'REMAND', 'ACTIVE')`,
      [testInmateCancelId, `INM-TRC-${suf}`, `91${suf}66`]
    );
  });

  after(async () => {
    try {
      if (createdTransferIds.length) {
        await pool.query(`DELETE FROM prison_transfer WHERE transfer_id IN (${createdTransferIds.map(() => '?').join(',')})`, createdTransferIds);
      }
      if (createdAssignIds.length) {
        await pool.query(`DELETE FROM cell_assignment WHERE assignment_id IN (${createdAssignIds.map(() => '?').join(',')})`, createdAssignIds);
      }
      if (createdInmateIds.length) {
        await pool.query(`DELETE FROM inmate WHERE inmate_id IN (${createdInmateIds.map(() => '?').join(',')})`, createdInmateIds);
      }
      if (createdCellIds.length) {
        await pool.query(`DELETE FROM cell WHERE cell_id IN (${createdCellIds.map(() => '?').join(',')})`, createdCellIds);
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

  test('1. Lookups enforce officer assigned prison and exclude ineligible/transferred inmates', async () => {
    const res = await prn1Officer.client.request('GET', '/api/officer/transfers/lookups');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.data.fromPrison.prison_id, 'PRN001');
    assert.ok(!res.data.data.destinationPrisons.some(p => p.prison_id === 'PRN001'));
    assert.ok(res.data.data.eligibleInmates.some(i => i.inmate_id === testInmateId));
    assert.ok(!res.data.data.eligibleInmates.some(i => i.inmate_id === 'INM009'), 'Completed transfer inmate excluded');
    assert.ok(!res.data.data.eligibleInmates.some(i => i.inmate_id === 'INM003'), 'Open PENDING transfer inmate excluded');
  });

  test('2. Create Transfer Request validates inputs, enforces server prison scope, saves PENDING', async () => {
    // Same-prison rejection
    const samePrison = await prn1Officer.client.request('POST', '/api/officer/transfers', {
      inmate_id: testInmateId,
      to_prison_id: 'PRN001',
      transfer_reason: 'Administrative / Institutional Requirements',
      priority: 'MEDIUM'
    });
    assert.strictEqual(samePrison.status, 400);

    // HIGH priority without meaningful remarks rejected
    const highNoRemarks = await prn1Officer.client.request('POST', '/api/officer/transfers', {
      inmate_id: testInmateId,
      to_prison_id: 'PRN002',
      transfer_reason: 'Security or Safety Reasons',
      priority: 'HIGH',
      remarks: 'short'
    });
    assert.strictEqual(highNoRemarks.status, 400);

    // Cross-prison officer cannot request transfer for PRN001 inmate
    const crossPrison = await prn2Officer.client.request('POST', '/api/officer/transfers', {
      inmate_id: testInmateId,
      to_prison_id: 'PRN003',
      transfer_reason: 'Administrative / Institutional Requirements',
      priority: 'MEDIUM'
    });
    assert.strictEqual(crossPrison.status, 403);

    // Valid transfer request created (use Sri Lanka local date matching MySQL CURDATE())
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());
    const createRes = await prn1Officer.client.request('POST', '/api/officer/transfers', {
      inmate_id: testInmateId,
      to_prison_id: 'PRN002',
      scheduled_date: today,
      transfer_reason: 'Prison Overcrowding / Accommodation Requirements',
      priority: 'HIGH',
      remarks: 'Authorized capacity balancing between Welikada and Colombo Remand'
    });
    assert.strictEqual(createRes.status, 201, JSON.stringify(createRes.data));
    const d = createRes.data.data;
    transferIdMain = d.transfer_id;
    transferRefMain = d.transfer_reference;
    createdTransferIds.push(transferIdMain);

    assert.strictEqual(d.from_prison_id, 'PRN001');
    assert.strictEqual(d.to_prison_id, 'PRN002');
    assert.strictEqual(d.requested_by, prn1Officer.staffId);
    assert.strictEqual(d.transfer_status, 'PENDING');
    assert.strictEqual(d.priority, 'HIGH');
    assert.strictEqual(d.direction, 'OUTGOING');

    // Duplicate concurrent transfer for same inmate blocked (409)
    const dupRes = await prn1Officer.client.request('POST', '/api/officer/transfers', {
      inmate_id: testInmateId,
      to_prison_id: 'PRN003',
      transfer_reason: 'Administrative / Institutional Requirements',
      priority: 'LOW'
    });
    assert.strictEqual(dupRes.status, 409);
  });

  test('3. Incoming, Outgoing, Unrelated Prison Isolation & Authorization Boundaries', async () => {
    // Outgoing visible to PRN001
    const outRes = await prn1Officer.client.request('GET', `/api/officer/transfers?direction=OUTGOING&search=${encodeURIComponent(transferRefMain)}`);
    assert.strictEqual(outRes.status, 200);
    assert.strictEqual(outRes.data.data.length, 1);
    assert.strictEqual(outRes.data.data[0].direction, 'OUTGOING');

    // Incoming visible to PRN002
    const inRes = await prn2Officer.client.request('GET', `/api/officer/transfers?direction=INCOMING&search=${encodeURIComponent(transferRefMain)}`);
    assert.strictEqual(inRes.status, 200);
    assert.strictEqual(inRes.data.data.length, 1);
    assert.strictEqual(inRes.data.data[0].direction, 'INCOMING');

    // Unrelated PRN003 cannot list or view transferIdMain
    const prn3List = await prn3Officer.client.request('GET', `/api/officer/transfers?search=${encodeURIComponent(transferRefMain)}`);
    assert.strictEqual(prn3List.status, 200);
    assert.strictEqual(prn3List.data.data.length, 0);

    const prn3Detail = await prn3Officer.client.request('GET', `/api/officer/transfers/${transferIdMain}`);
    assert.strictEqual(prn3Detail.status, 403);

    // Prison Officer cannot self-approve or reject PENDING transfer
    const appAttempt = await prn1Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/approve`);
    assert.strictEqual(appAttempt.status, 403);

    const rejAttempt = await prn2Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/reject`);
    assert.strictEqual(rejAttempt.status, 403);

    // Cannot schedule or dispatch a PENDING transfer
    const earlySched = await prn1Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/schedule`, {
      scheduled_date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date())
    });
    assert.strictEqual(earlySched.status, 400);
  });

  test('4. Full Authorized Lifecycle: APPROVED -> SCHEDULED -> IN_TRANSIT -> COMPLETED + Inmate & Cell Updates', async () => {
    // Simulate authorized department approval in DB
    await pool.execute("UPDATE prison_transfer SET transfer_status = 'APPROVED' WHERE transfer_id = ?", [transferIdMain]);

    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());

    // Receiving prison cannot schedule outgoing transfer
    const prn2Sched = await prn2Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/schedule`, {
      scheduled_date: today
    });
    assert.strictEqual(prn2Sched.status, 403);

    // Originating prison schedules APPROVED -> SCHEDULED
    const schedRes = await prn1Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/schedule`, {
      scheduled_date: today,
      remarks: 'Escort bus unit #2 confirmed'
    });
    assert.strictEqual(schedRes.status, 200);
    assert.strictEqual(schedRes.data.data.transfer_status, 'SCHEDULED');

    // Originating prison dispatches SCHEDULED -> IN_TRANSIT (inmate still at PRN001 until arrival confirmed)
    const dispRes = await prn1Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/dispatch`, {
      remarks: 'Departed Welikada main gate at 08:30'
    });
    assert.strictEqual(dispRes.status, 200);
    assert.strictEqual(dispRes.data.data.transfer_status, 'IN_TRANSIT');

    const [[inmDuringTransit]] = await pool.query('SELECT prison_id, cell_id FROM inmate WHERE inmate_id = ?', [testInmateId]);
    assert.strictEqual(inmDuringTransit.prison_id, 'PRN001', 'Inmate prison stays PRN001 while IN_TRANSIT');

    // Originating or unrelated prison CANNOT confirm arrival
    const prn1Complete = await prn1Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/complete`, {});
    assert.strictEqual(prn1Complete.status, 403);
    const prn3Complete = await prn3Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/complete`, {});
    assert.strictEqual(prn3Complete.status, 403);

    // Receiving prison PRN002 confirms arrival -> COMPLETED + updates inmate.prison_id + closes cell assignment
    const compRes = await prn2Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/complete`, {
      remarks: 'Received in custody at Colombo Central Remand'
    });
    assert.strictEqual(compRes.status, 200, JSON.stringify(compRes.data));
    assert.strictEqual(compRes.data.data.transfer_status, 'COMPLETED');
    assert.strictEqual(compRes.data.data.current_prison_id, 'PRN002');

    const [[inmAfter]] = await pool.query('SELECT prison_id, cell_id FROM inmate WHERE inmate_id = ?', [testInmateId]);
    assert.strictEqual(inmAfter.prison_id, 'PRN002');
    assert.strictEqual(inmAfter.cell_id, null);

    const [[assignAfter]] = await pool.query('SELECT status FROM cell_assignment WHERE assignment_id = ?', [testAssignId]);
    assert.strictEqual(assignAfter.status, 'ENDED');

    const [[cellAfter]] = await pool.query('SELECT status FROM cell WHERE cell_id = ?', [testCellId]);
    assert.strictEqual(cellAfter.status, 'AVAILABLE', 'Released 1-capacity cell reverts from FULL to AVAILABLE');

    // Duplicate completion prevented (409)
    const dupComp = await prn2Officer.client.request('PATCH', `/api/officer/transfers/${transferIdMain}/complete`, {});
    assert.strictEqual(dupComp.status, 409);
  });

  test('5. Cancellation Workflow, Statistics & RBAC Boundaries', async () => {
    const reqCancel = await prn1Officer.client.request('POST', '/api/officer/transfers', {
      inmate_id: testInmateCancelId,
      to_prison_id: 'PRN003',
      transfer_reason: 'Court-Related Requirements',
      priority: 'LOW',
      remarks: 'Routine court request'
    });
    assert.strictEqual(reqCancel.status, 201);
    transferIdCancel = reqCancel.data.data.transfer_id;
    createdTransferIds.push(transferIdCancel);

    await pool.execute("UPDATE prison_transfer SET transfer_status = 'APPROVED' WHERE transfer_id = ?", [transferIdCancel]);

    // Receiving prison cannot cancel outgoing transfer
    const prn3Cancel = await prn3Officer.client.request('PATCH', `/api/officer/transfers/${transferIdCancel}/cancel`, {});
    assert.strictEqual(prn3Cancel.status, 403);

    // Originating prison cancels APPROVED transfer
    const canRes = await prn1Officer.client.request('PATCH', `/api/officer/transfers/${transferIdCancel}/cancel`, {
      remarks: 'Court hearing adjourned indefinitely'
    });
    assert.strictEqual(canRes.status, 200);
    assert.strictEqual(canRes.data.data.transfer_status, 'CANCELLED');

    // Statistics returns DB aggregates for officer's prison
    const statRes = await prn1Officer.client.request('GET', '/api/officer/transfers/statistics');
    assert.strictEqual(statRes.status, 200);
    assert.ok(statRes.data.data.totalTransfers >= 2);
    assert.ok(statRes.data.data.completedTransfers >= 1);
    assert.ok(statRes.data.data.cancelledOrRejectedTransfers >= 1);

    // Legal Officer forbidden (403) & Unauthenticated (401)
    const legRes = await legalOfficer.client.request('GET', '/api/officer/transfers');
    assert.strictEqual(legRes.status, 403);

    const anonClient = new Client(baseUrl);
    const anonRes = await anonClient.request('GET', '/api/officer/transfers');
    assert.strictEqual(anonRes.status, 401);
  });

  test('6. Inmate Management Dossier Transfer History, Joined Names, Current Prison & Prison-Scope RBAC', async () => {
    // 1. Receiving officer (PRN002) loads dossier for testInmateId (completed transfer PRN001 -> PRN002)
    const dossierRes = await prn2Officer.client.request('GET', `/api/officer/prisoners/${testInmateId}`);
    assert.strictEqual(dossierRes.status, 200, JSON.stringify(dossierRes.data));
    assert.strictEqual(dossierRes.data.data.prison_id, 'PRN002');
    assert.strictEqual(dossierRes.data.data.prison_name, 'Colombo Central Remand Prison');
    assert.ok(Array.isArray(dossierRes.data.data.transfers));
    assert.strictEqual(dossierRes.data.data.transfers.length, 1);

    const trf = dossierRes.data.data.transfers[0];
    assert.strictEqual(trf.transfer_reference, transferRefMain);
    assert.strictEqual(trf.from_prison, 'Welikada Maximum Security Prison');
    assert.strictEqual(trf.to_prison, 'Colombo Central Remand Prison');
    assert.strictEqual(trf.requested_by, prn1Officer.staffId);
    assert.ok(trf.requested_by_name);
    assert.strictEqual(trf.transfer_status, 'COMPLETED');
    assert.ok(trf.created_at);
    assert.ok(trf.updated_at);

    // 2. Direct inmate transfer history endpoint returns same joined history
    const histRes = await prn2Officer.client.request('GET', `/api/officer/inmates/${testInmateId}/transfers`);
    assert.strictEqual(histRes.status, 200);
    assert.strictEqual(histRes.data.data.length, 1);
    assert.strictEqual(histRes.data.data[0].from_prison, 'Welikada Maximum Security Prison');
    assert.strictEqual(histRes.data.data[0].to_prison, 'Colombo Central Remand Prison');

    // 3. Cancelled transfer on testInmateCancelId keeps current prison as PRN001
    const cancelDossier = await prn1Officer.client.request('GET', `/api/officer/prisoners/${testInmateCancelId}`);
    assert.strictEqual(cancelDossier.status, 200);
    assert.strictEqual(cancelDossier.data.data.prison_id, 'PRN001');
    assert.strictEqual(cancelDossier.data.data.prison_name, 'Welikada Maximum Security Prison');
    assert.strictEqual(cancelDossier.data.data.transfers[0].transfer_status, 'CANCELLED');

    // 4. Unauthorized prison officers & other roles cannot view out-of-scope inmate transfer history
    const outScopePrn1 = await prn1Officer.client.request('GET', `/api/officer/inmates/${testInmateId}/transfers`);
    assert.strictEqual(outScopePrn1.status, 403);

    const outScopePrn3 = await prn3Officer.client.request('GET', `/api/officer/inmates/${testInmateId}/transfers`);
    assert.strictEqual(outScopePrn3.status, 403);

    const legHistory = await legalOfficer.client.request('GET', `/api/officer/inmates/${testInmateId}/transfers`);
    assert.strictEqual(legHistory.status, 403);

    const anonHistory = await new Client(baseUrl).request('GET', `/api/officer/inmates/${testInmateId}/transfers`);
    assert.strictEqual(anonHistory.status, 401);
  });
});
