'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const argon2 = require('argon2');
const otplib = require('otplib');

const app = require('../src/app');
const pool = require('../src/config/database');
const { ARGON2_CONFIG } = require('../src/config/security');
const { generateTotpSetup } = require('../src/services/twoFactorService');
const { generateCustomId } = require('../src/services/idGeneratorService');

function getTotpCode(secret) {
  return typeof otplib.generateSync === 'function'
    ? otplib.generateSync({ secret })
    : otplib.authenticator.generate(secret);
}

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
      Origin: 'http://localhost:5173',
      ...customHeaders
    };

    if (this.cookies.length > 0) {
      headers.Cookie = this.cookies.join('; ');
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
        this.cookies = this.cookies.filter((c) => !c.startsWith(`${cookieName}=`));
        this.cookies.push(cookiePart);
      }
    }

    const newCsrf = res.headers.get('x-csrf-token');
    if (newCsrf) {
      this.csrfToken = newCsrf;
    }

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();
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

  async put(reqPath, body = null, headers = {}) {
    if (!this.csrfToken) {
      await this.get('/api/auth/csrf');
    }
    return this.request('PUT', reqPath, body, headers);
  }
}

const SUFFIX = 'IDT99';
const OFFICER_USERNAME = `officer_${SUFFIX.toLowerCase()}`;
const OFFICER_STAFF_NUM = `STF-${SUFFIX}-1`;
const OFFICER_NIC = '198812345099';
const OFFICER_EMAIL = `officer.${SUFFIX.toLowerCase()}@jail.gov.lk`;
const PASSWORD = 'PrisonOfficer#2026';

test('Prison Officer Incident, Discipline, Recording-Only Transfers & Rehab Restriction', async (t) => {
  let server;
  let port;
  let officerClient;
  let officerStaffId = null;
  let officerUserId = null;
  let inmatePrn1Id = null;
  let inmatePrn2Id = null;
  const createdIncidentIds = [];
  const createdTransferIds = [];

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      port = server.address().port;
      officerClient = new TestClient(`http://127.0.0.1:${port}`);
      resolve();
    });
  });

  async function cleanup() {
    for (const id of createdIncidentIds) {
      await pool.execute('DELETE FROM incident WHERE incident_id = ?', [id]);
    }
    for (const id of createdTransferIds) {
      await pool.execute('DELETE FROM prison_transfer WHERE transfer_id = ?', [id]);
    }
    if (inmatePrn1Id) {
      await pool.execute('DELETE FROM admission WHERE inmate_id = ?', [inmatePrn1Id]);
      await pool.execute('DELETE FROM cell_assignment WHERE inmate_id = ?', [inmatePrn1Id]);
      await pool.execute('DELETE FROM incident WHERE inmate_id = ?', [inmatePrn1Id]);
      await pool.execute('DELETE FROM prison_transfer WHERE inmate_id = ?', [inmatePrn1Id]);
      await pool.execute('DELETE FROM inmate WHERE inmate_id = ?', [inmatePrn1Id]);
    }
    if (inmatePrn2Id) {
      await pool.execute('DELETE FROM inmate WHERE inmate_id = ?', [inmatePrn2Id]);
    }
    await pool.execute('DELETE FROM useraccount WHERE username = ?', [OFFICER_USERNAME]);
    await pool.execute('DELETE FROM staff WHERE staff_number = ? OR NIC = ?', [OFFICER_STAFF_NUM, OFFICER_NIC]);
  }

  await cleanup();

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    try {
      await cleanup();
    } catch (_) {
      // ignore test cleanup error
    }
    const { sessionStore } = require('../src/config/session');
    if (sessionStore && sessionStore.close) {
      sessionStore.close();
    }
    await pool.end();
  });

  // Setup PRISON_OFFICER on PRN001, one inmate in PRN001, one inmate in PRN002
  officerStaffId = await generateCustomId('staff', pool);
  await pool.execute(
    `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
     VALUES (?, ?, 'Inspector Nalin Jayawardena', ?, '1988-03-20', 'MALE', 'Prison Officer', 'Security', 'PRN001', '0775551122', ?, '2024-02-01', 'ACTIVE')`,
    [officerStaffId, OFFICER_STAFF_NUM, OFFICER_NIC, OFFICER_EMAIL]
  );

  const passHash = await argon2.hash(PASSWORD, ARGON2_CONFIG);
  const { secret, encryptedSecret } = await generateTotpSetup(OFFICER_USERNAME);
  officerUserId = await generateCustomId('useraccount', pool);
  await pool.execute(
    `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, two_factor_secret_encrypted, account_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'PRISON_OFFICER', 1, ?, 'ACTIVE', NOW(), NOW())`,
    [officerUserId, officerStaffId, OFFICER_USERNAME, passHash, encryptedSecret]
  );

  inmatePrn1Id = await generateCustomId('inmate', pool);
  await pool.execute(
    `INSERT INTO inmate (inmate_id, inmate_number, first_name, last_name, full_name, date_of_birth, gender, NIC, prison_id, legal_status, inmate_status, admission_date)
     VALUES (?, ?, 'Kasun', 'Bandara', 'Kasun Bandara Test', '1993-07-11', 'MALE', '199307119099', 'PRN001', 'REMAND', 'ACTIVE', CURDATE())`,
    [inmatePrn1Id, `INM-${SUFFIX}-1`]
  );

  inmatePrn2Id = await generateCustomId('inmate', pool);
  await pool.execute(
    `INSERT INTO inmate (inmate_id, inmate_number, first_name, last_name, full_name, date_of_birth, gender, NIC, prison_id, legal_status, inmate_status, admission_date)
     VALUES (?, ?, 'Other', 'Inmate', 'Other Prison Inmate', '1991-02-14', 'MALE', '199102149088', 'PRN002', 'CONVICTED', 'ACTIVE', CURDATE())`,
    [inmatePrn2Id, `INM-${SUFFIX}-2`]
  );

  const loginRes = await officerClient.post('/api/auth/login', {
    username: OFFICER_USERNAME,
    password: PASSWORD
  });
  assert.strictEqual(loginRes.status, 200);
  const mfaRes = await officerClient.post('/api/auth/mfa/verify', {
    code: getTotpCode(secret),
    isRecoveryCode: false
  });
  assert.strictEqual(mfaRes.status, 200);
  await officerClient.get('/api/auth/csrf');

  await t.test('Test A: Incident Management CRUD, search, filters, statistics & prison scoping', async () => {
    const createRes = await officerClient.post('/api/officer/incidents', {
      inmate_id: inmatePrn1Id,
      incident_type: 'Contraband Detection',
      incident_date: '2026-12-10',
      incident_time: '14:25',
      severity: 'HIGH',
      location: 'Block B - Corridor 2',
      description: 'Found concealed SIM card during midday bunk inspection.',
      investigation_details: 'Unit security supervisor logged chain of custody.',
      action_taken: 'Contraband sealed; cell searched.',
      incident_status: 'INVESTIGATING',
      remarks: 'Requires follow-up review.'
    });

    assert.strictEqual(createRes.status, 201);
    assert.strictEqual(createRes.data.success, true);
    const incident = createRes.data.data;
    assert.ok(incident.incident_id);
    assert.ok(incident.incidentId);
    assert.ok(incident.incident_code);
    createdIncidentIds.push(incident.incident_id);

    // Search by incident_code and inmate name
    const listByCode = await officerClient.get(`/api/officer/incidents?search=${encodeURIComponent(incident.incident_code)}&severity=HIGH&incident_status=INVESTIGATING&date_from=2026-12-01&date_to=2026-12-31&page=1&limit=10`);
    assert.strictEqual(listByCode.status, 200);
    assert.strictEqual(listByCode.data.data.length, 1);
    assert.strictEqual(listByCode.data.data[0].incident_id, incident.incident_id);
    assert.strictEqual(listByCode.data.data[0].inmate_name, 'Kasun Bandara Test');
    assert.ok(listByCode.data.pagination);
    assert.ok(listByCode.data.statistics);
    assert.ok(listByCode.data.statistics.total >= 1);

    // View single incident
    const viewRes = await officerClient.get(`/api/officer/incidents/${incident.incident_id}`);
    assert.strictEqual(viewRes.status, 200);
    assert.strictEqual(viewRes.data.data.incident_id, incident.incident_id);
    assert.strictEqual(viewRes.data.data.investigation_details, 'Unit security supervisor logged chain of custody.');

    // Update incident
    const editRes = await officerClient.put(`/api/officer/incidents/${incident.incident_id}`, {
      incident_status: 'RESOLVED',
      action_taken: 'Contraband confiscated and formal caution issued.',
      remarks: 'Inquiry completed.'
    });
    assert.strictEqual(editRes.status, 200);
    assert.strictEqual(editRes.data.data.incident_status, 'RESOLVED');
    assert.strictEqual(editRes.data.data.action_taken, 'Contraband confiscated and formal caution issued.');

    // Verify in MySQL
    const [[dbRow]] = await pool.query('SELECT incident_status, action_taken, remarks FROM incident WHERE incident_id = ?', [incident.incident_id]);
    assert.strictEqual(dbRow.incident_status, 'RESOLVED');
    assert.strictEqual(dbRow.action_taken, 'Contraband confiscated and formal caution issued.');

    // Cross-prison inmate must be rejected with 403
    const crossRes = await officerClient.post('/api/officer/incidents', {
      inmate_id: inmatePrn2Id,
      incident_type: 'Contraband Detection',
      severity: 'LOW',
      location: 'Gate',
      description: 'Cross-prison attempt test.'
    });
    assert.strictEqual(crossRes.status, 403);
  });

  await t.test('Test B: Discipline Management endpoints are blocked (403) while Incident Management works normally', async () => {
    const discRoot = await officerClient.get('/api/officer/discipline');
    assert.strictEqual(discRoot.status, 403);
    assert.strictEqual(discRoot.data.success, false);

    const discSub = await officerClient.get('/api/officer/discipline/records');
    assert.strictEqual(discSub.status, 403);

    const discPost = await officerClient.post('/api/officer/discipline', { description: 'Blocked' });
    assert.strictEqual(discPost.status, 403);

    // Normal incident reporting remains unaffected
    const incCreate = await officerClient.post('/api/officer/incidents', {
      inmate_id: inmatePrn1Id,
      incident_type: 'Rule Violation',
      incident_date: '2026-12-11',
      incident_time: '09:15',
      severity: 'MEDIUM',
      location: 'Dining Hall',
      description: 'Refused lawful officer instruction during morning parade.',
      investigation_details: 'Witness statements taken from two duty officers.',
      action_taken: 'Formal caution issued by supervising officer.',
      incident_status: 'UNDER_REVIEW',
      remarks: 'Incident record logged.'
    });

    assert.strictEqual(incCreate.status, 201);
    const incId = incCreate.data.data.incident_id;
    createdIncidentIds.push(incId);

    const incList = await officerClient.get('/api/officer/incidents?incident_status=UNDER_REVIEW&page=1&limit=20');
    assert.strictEqual(incList.status, 200);
    const found = incList.data.data.find((r) => r.incident_id === incId);
    assert.ok(found, 'Incident record should appear in Incident Management list');
    assert.strictEqual(found.incident_type, 'Rule Violation');

    const incEdit = await officerClient.put(`/api/officer/incidents/${incId}`, {
      incident_status: 'RESOLVED',
      action_taken: 'Resolved and logged in incident register.'
    });
    assert.strictEqual(incEdit.status, 200);
    assert.strictEqual(incEdit.data.data.incident_status, 'RESOLVED');
  });

  await t.test('Test C: Recording-only Prison Transfer records & edits directly without mutating inmate.prison_id', async () => {
    // 1. Verify lookups return officer prison, staff metadata, active destinations excluding PRN001, and only PRN001 eligible inmates
    const lookupsRes = await officerClient.get('/api/officer/transfers/lookups');
    assert.strictEqual(lookupsRes.status, 200);
    const ld = lookupsRes.data.data;
    assert.strictEqual(ld.fromPrison.prison_id, 'PRN001');
    assert.strictEqual(ld.officerStaff.staff_id, officerStaffId);
    assert.ok(ld.officerStaff.full_name);
    assert.ok(Array.isArray(ld.destinationPrisons) && ld.destinationPrisons.length > 0);
    assert.ok(!ld.destinationPrisons.some((p) => p.prison_id === 'PRN001'), 'Source prison excluded from destinations');
    assert.ok(Object.prototype.hasOwnProperty.call(ld.destinationPrisons[0], 'address'));
    assert.ok(ld.eligibleInmates.some((i) => i.inmate_id === inmatePrn1Id));
    assert.ok(!ld.eligibleInmates.some((i) => i.inmate_id === inmatePrn2Id), 'Cross-prison inmate excluded');

    // 2. Scheduled date earlier than transfer date rejected (400)
    const badDateRes = await officerClient.post('/api/officer/transfers', {
      inmate_id: inmatePrn1Id,
      to_prison_id: 'PRN002',
      request_date: '2026-12-15',
      scheduled_date: '2026-12-10',
      transfer_reason: 'Security and Safety',
      priority: 'MEDIUM'
    });
    assert.strictEqual(badDateRes.status, 400);

    // 3. HIGH/URGENT without explanation in remarks rejected (400)
    const badPriorityRes = await officerClient.post('/api/officer/transfers', {
      inmate_id: inmatePrn1Id,
      to_prison_id: 'PRN002',
      request_date: '2026-12-12',
      transfer_reason: 'Security and Safety',
      priority: 'URGENT',
      remarks: 'short'
    });
    assert.strictEqual(badPriorityRes.status, 400);

    const [[prn2Row]] = await pool.query('SELECT prison_name FROM prison WHERE prison_id = ?', ['PRN002']);
    const [[prn3Row]] = await pool.query('SELECT prison_name FROM prison WHERE prison_id = ?', ['PRN003']);
    const prn2Name = prn2Row.prison_name;
    const prn3Name = prn3Row.prison_name;

    // 4. Create transfer sending selected prison name + id (spoofed from_prison_id & requested_by must be ignored)
    const createTransfer = await officerClient.post('/api/officer/transfers', {
      inmate_id: inmatePrn1Id,
      from_prison_id: 'PRN999',
      requested_by: 'STF_SPOOFED',
      to_prison_id: 'PRN002',
      destination: prn2Name,
      request_date: '2026-12-12',
      scheduled_date: '2026-12-20',
      transfer_reason: 'Security and Safety',
      priority: 'HIGH',
      transfer_status: 'PENDING',
      remarks: 'Recorded directly by prison officer'
    });

    assert.strictEqual(createTransfer.status, 201);
    assert.strictEqual(createTransfer.data.success, true);
    const tr = createTransfer.data.data;
    assert.ok(tr.transfer_id);
    assert.ok(tr.transfer_reference);
    assert.strictEqual(tr.from_prison_id, 'PRN001');
    assert.strictEqual(tr.to_prison_id, 'PRN002');
    assert.strictEqual(tr.destination, prn2Name, 'destination must store actual prison_name, not prison_id');
    assert.strictEqual(tr.destination_prison_name, prn2Name);
    assert.strictEqual(tr.requested_by, officerStaffId);
    assert.ok(tr.requested_by_staff_number);
    createdTransferIds.push(tr.transfer_id);

    // Verify destination column in MySQL directly stores the prison NAME
    const [[dbTransferCreate]] = await pool.query('SELECT destination, to_prison_id FROM prison_transfer WHERE transfer_id = ?', [tr.transfer_id]);
    assert.strictEqual(dbTransferCreate.destination, prn2Name);
    assert.strictEqual(dbTransferCreate.to_prison_id, 'PRN002');

    // Check inmate.prison_id is UNCHANGED
    const [[inmateAfterCreate]] = await pool.query('SELECT prison_id FROM inmate WHERE inmate_id = ?', [inmatePrn1Id]);
    assert.strictEqual(inmateAfterCreate.prison_id, 'PRN001');

    // 5. Verify View Details, Filtering (including destination filter & NULL-destination legacy records) & Statistics
    const detailRes = await officerClient.get(`/api/officer/transfers/${tr.transfer_id}`);
    assert.strictEqual(detailRes.status, 200);
    assert.strictEqual(detailRes.data.data.transfer_reference, tr.transfer_reference);
    assert.strictEqual(detailRes.data.data.destination, prn2Name);
    assert.strictEqual(detailRes.data.data.destination_prison_name, prn2Name);
    assert.ok(Object.prototype.hasOwnProperty.call(detailRes.data.data, 'current_cell'));

    const filteredRes = await officerClient.get(`/api/officer/transfers?direction=OUTGOING&destination=${encodeURIComponent(prn2Name)}&priority=HIGH&search=${encodeURIComponent(tr.transfer_reference)}`);
    assert.strictEqual(filteredRes.status, 200);
    assert.strictEqual(filteredRes.data.data.length, 1);

    // Ensure existing records with destination = NULL still retrieve cleanly
    const allListRes = await officerClient.get('/api/officer/transfers?limit=25');
    assert.strictEqual(allListRes.status, 200);
    assert.ok(Array.isArray(allListRes.data.data) && allListRes.data.data.length >= 1);

    const statsRes = await officerClient.get('/api/officer/transfers/statistics');
    assert.strictEqual(statsRes.status, 200);
    assert.ok(statsRes.data.data.totalTransfers >= 1);
    assert.ok(statsRes.data.data.outgoingTransfers >= 1);

    // 6. Edit transfer destination directly via PUT /api/officer/transfers/:id (even setting COMPLETED must NOT mutate inmate.prison_id)
    const editTransfer = await officerClient.put(`/api/officer/transfers/${tr.transfer_id}`, {
      to_prison_id: 'PRN003',
      destination: prn3Name,
      scheduled_date: '2026-12-22',
      transfer_reason: 'Court-Related Reasons',
      priority: 'URGENT',
      transfer_status: 'COMPLETED',
      remarks: 'Transfer detail record updated'
    });

    assert.strictEqual(editTransfer.status, 200);
    assert.strictEqual(editTransfer.data.data.transfer_reference, tr.transfer_reference);
    assert.strictEqual(editTransfer.data.data.requested_by, officerStaffId);
    assert.strictEqual(editTransfer.data.data.destination, prn3Name);
    assert.strictEqual(editTransfer.data.data.to_prison_id, 'PRN003');
    assert.strictEqual(editTransfer.data.data.destination_prison_name, prn3Name);
    assert.strictEqual(editTransfer.data.data.transfer_status, 'COMPLETED');
    assert.strictEqual(editTransfer.data.data.priority, 'URGENT');

    const [[dbTransferEdit]] = await pool.query('SELECT destination, to_prison_id FROM prison_transfer WHERE transfer_id = ?', [tr.transfer_id]);
    assert.strictEqual(dbTransferEdit.destination, prn3Name);
    assert.strictEqual(dbTransferEdit.to_prison_id, 'PRN003');

    const [[inmateAfterEdit]] = await pool.query('SELECT prison_id FROM inmate WHERE inmate_id = ?', [inmatePrn1Id]);
    assert.strictEqual(inmateAfterEdit.prison_id, 'PRN001', 'Recording or editing a transfer must NOT alter inmate.prison_id');
  });

  await t.test('Test D: Prison Officer Rehabilitation Access Removal (403 on officer & rehabilitation routes)', async () => {
    const officerRehab = await officerClient.get('/api/officer/rehabilitation');
    assert.strictEqual(officerRehab.status, 403);
    assert.strictEqual(officerRehab.data.success, false);

    const rehabProg = await officerClient.get('/api/rehabilitation/programmes');
    assert.strictEqual(rehabProg.status, 403);

    const rehabEnroll = await officerClient.get('/api/rehabilitation/enrollments');
    assert.strictEqual(rehabEnroll.status, 403);
  });
});
