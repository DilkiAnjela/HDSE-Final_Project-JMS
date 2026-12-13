'use strict';

const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const argon2 = require('argon2');
const pool = require('../src/config/database');
const app = require('../src/app');
const { ARGON2_CONFIG } = require('../src/config/security');
const { generateCustomId } = require('../src/services/idGeneratorService');

const STORAGE_DIR = path.resolve(__dirname, '../storage/reports');

class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = [];
    this.csrfToken = null;
  }

  async getCsrf() {
    const res = await this.request('GET', '/api/auth/csrf');
    if (res.data?.csrfToken) this.csrfToken = res.data.csrfToken;
    return res;
  }

  async get(urlPath, raw = false) {
    return this.request('GET', urlPath, null, {}, raw);
  }

  async post(urlPath, body) {
    if (!this.csrfToken) await this.getCsrf();
    return this.request('POST', urlPath, body);
  }

  async request(method, reqPath, body = null, customHeaders = {}, raw = false) {
    const url = new URL(reqPath, this.baseUrl);
    const headers = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'Origin': 'http://localhost:5173',
      ...customHeaders
    };

    if (this.cookies.length > 0) headers['Cookie'] = this.cookies.join('; ');
    if (this.csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const options = { method: method.toUpperCase(), headers };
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
    if (newCsrf) this.csrfToken = newCsrf;

    if (raw) {
      const arrayBuf = await res.arrayBuffer();
      return { status: res.status, headers: res.headers, buffer: Buffer.from(arrayBuf) };
    }

    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    return { status: res.status, headers: res.headers, data: json };
  }
}

test('Inmate-Based Reports, Full Reports & Medical Clinical Reports Integration Suite', async (t) => {
  let server;
  let baseUrl;
  const createdReportIds = [];
  const createdFiles = [];

  const testTag = 'RPT99';
  const usernames = [
    `adm_${testTag}`,
    `po_${testTag}`,
    `leg_${testTag}`,
    `med_${testTag}`,
    `reh_${testTag}`
  ];
  const staffNumbers = [
    `STF-${testTag}-ADM`,
    `STF-${testTag}-PO`,
    `STF-${testTag}-LEG`,
    `STF-${testTag}-MED`,
    `STF-${testTag}-REH`
  ];
  const nics = [
    '198811110001',
    '198811110002',
    '198811110003',
    '198811110004',
    '198811110005'
  ];

  let richInmateId;
  let sparseInmateId;
  let testVisitId;
  let testVisitorId;
  let testAdmissionId;
  let testCellAssignmentId;
  let testIncidentId;
  let testCaseId;
  let testHearingId;
  let testLegalDocId;
  let testMedicalRecordId;
  let testProgramId;
  let testEnrollmentId;
  let medStaffId;

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const cleanup = async () => {
    try {
      for (const f of createdFiles) {
        const p = path.join(STORAGE_DIR, path.basename(f));
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
      const [staleRpts] = await pool.query(
        `SELECT report_id, file_name FROM reports
         WHERE user_account_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?, ?, ?, ?))
            OR staff_id IN (SELECT staff_id FROM staff WHERE staff_number IN (?, ?, ?, ?, ?))`,
        [...usernames, ...staffNumbers]
      ).catch(() => [[]]);
      for (const r of staleRpts || []) {
        if (r.file_name) {
          const p = path.join(STORAGE_DIR, path.basename(r.file_name));
          if (fs.existsSync(p)) fs.unlinkSync(p);
        }
        await pool.query('DELETE FROM reports WHERE report_id = ?', [r.report_id]).catch(() => {});
      }
      for (const rid of createdReportIds) {
        await pool.query('DELETE FROM reports WHERE report_id = ?', [rid]).catch(() => {});
      }
      await pool.query(
        'DELETE FROM audit_logs WHERE user_id IN (SELECT user_id FROM useraccount WHERE username IN (?, ?, ?, ?, ?))',
        usernames
      ).catch(() => {});
      await pool.query('DELETE FROM programenrollment WHERE enrollment_code = ?', [`ENR-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM rehabilitationprogram WHERE program_code = ?', [`PGM-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM medicalrecord WHERE record_reference = ?', [`MED-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM legal_document WHERE document_reference = ?', [`DOC-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM courthearing WHERE hearing_code = ?', [`HRG-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM courtcase WHERE case_number = ?', ['CASE-RPT-99']).catch(() => {});
      await pool.query('DELETE FROM incident WHERE incident_code = ?', [`INC-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM visit WHERE visitor_pass_number = ?', [`PASS-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM visitor WHERE visitor_number = ?', [`VTR-${testTag}`]).catch(() => {});
      await pool.query('DELETE FROM cell_assignment WHERE inmate_id IN (SELECT inmate_id FROM inmate WHERE inmate_number IN (?, ?))', [`INM-${testTag}-01`, `INM-${testTag}-02`]).catch(() => {});
      await pool.query('DELETE FROM admission WHERE admission_number = ?', [`ADM-${testTag}-01`]).catch(() => {});
      await pool.query('DELETE FROM inmate WHERE inmate_number IN (?, ?)', [`INM-${testTag}-01`, `INM-${testTag}-02`]).catch(() => {});
      await pool.query('DELETE FROM useraccount WHERE username IN (?, ?, ?, ?, ?)', usernames).catch(() => {});
      await pool.query('DELETE FROM staff WHERE staff_number IN (?, ?, ?, ?, ?) OR NIC IN (?, ?, ?, ?, ?)', [...staffNumbers, ...nics]).catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
  };

  await cleanup();

  // Seed test prison staff & active users (2FA disabled for isolated API testing)
  const [[prisonRow]] = await pool.query('SELECT prison_id FROM prison ORDER BY prison_id ASC LIMIT 1');
  assert.ok(prisonRow?.prison_id, 'Database must have at least one prison');
  const testPrisonId = prisonRow.prison_id;

  const [[cellRow]] = await pool.query('SELECT cell_id FROM cell WHERE prison_id = ? LIMIT 1', [testPrisonId]);
  const testCellId = cellRow?.cell_id || null;

  const passHash = await argon2.hash('ReportTest#2026', ARGON2_CONFIG);
  const roleSpecs = [
    { role: 'SYSTEM_ADMIN', username: usernames[0], staffNo: staffNumbers[0], nic: nics[0], name: 'Rpt Admin Test', desig: 'System Admin' },
    { role: 'PRISON_OFFICER', username: usernames[1], staffNo: staffNumbers[1], nic: nics[1], name: 'Rpt Officer Test', desig: 'Prison Officer' },
    { role: 'LEGAL_OFFICER', username: usernames[2], staffNo: staffNumbers[2], nic: nics[2], name: 'Rpt Legal Test', desig: 'Legal Officer' },
    { role: 'MEDICAL_OFFICER', username: usernames[3], staffNo: staffNumbers[3], nic: nics[3], name: 'Dr. Rpt Med Test', desig: 'Medical Officer' },
    { role: 'REHABILITATION_OFFICER', username: usernames[4], staffNo: staffNumbers[4], nic: nics[4], name: 'Rpt Rehab Test', desig: 'Rehabilitation Officer' }
  ];

  const staffIdsByRole = {};
  for (const spec of roleSpecs) {
    const sid = await generateCustomId('staff', pool);
    staffIdsByRole[spec.role] = sid;
    await pool.query(
      `INSERT INTO staff (staff_id, staff_number, full_name, NIC, date_of_birth, gender, designation, department, prison_id, phone, email, date_joined, status)
       VALUES (?, ?, ?, ?, '1986-05-10', 'MALE', ?, 'Operations', ?, '+94771112233', ?, '2024-01-01', 'ACTIVE')`,
      [sid, spec.staffNo, spec.name, spec.nic, spec.desig, testPrisonId, `${spec.username}@jms.gov.lk`]
    );
    const uid = await generateCustomId('useraccount', pool);
    await pool.query(
      `INSERT INTO useraccount (user_id, staff_id, username, password_hash, role, two_factor_enabled, account_status, created_at)
       VALUES (?, ?, ?, ?, ?, 0, 'ACTIVE', NOW())`,
      [uid, sid, spec.username, passHash, spec.role]
    );
  }
  medStaffId = staffIdsByRole.MEDICAL_OFFICER;

  // Seed rich inmate + linked domain rows (all independent 1-row entries to verify zero Cartesian duplicates)
  richInmateId = await generateCustomId('inmate', pool);
  await pool.query(
    `INSERT INTO inmate (inmate_id, inmate_number, first_name, last_name, full_name, NIC, date_of_birth, gender, nationality, address, admission_date, prison_id, cell_id, legal_status, inmate_status)
     VALUES (?, ?, 'Kasun', 'ReportRich', 'Kasun ReportRich', '199122334455', '1991-06-15', 'MALE', 'Sri Lankan', 'Colombo 10', '2026-01-10', ?, ?, 'CONVICTED', 'ACTIVE')`,
    [richInmateId, `INM-${testTag}-01`, testPrisonId, testCellId]
  );

  sparseInmateId = await generateCustomId('inmate', pool);
  await pool.query(
    `INSERT INTO inmate (inmate_id, inmate_number, first_name, last_name, full_name, NIC, date_of_birth, gender, nationality, address, admission_date, prison_id, cell_id, legal_status, inmate_status)
     VALUES (?, ?, 'Nimal', 'ReportSparse', 'Nimal ReportSparse', '199222334466', '1992-07-20', 'MALE', 'Sri Lankan', 'Kandy', '2026-02-01', ?, ?, 'REMAND', 'ACTIVE')`,
    [sparseInmateId, `INM-${testTag}-02`, testPrisonId, testCellId]
  );

  testAdmissionId = await generateCustomId('admission', pool);
  await pool.query(
    `INSERT INTO admission (admission_id, inmate_id, prison_id, admission_number, admission_date, admission_time, admission_type, legal_status, committing_authority, court_name, case_number)
     VALUES (?, ?, ?, ?, '2026-01-10', '09:30:00', 'Convicted / Sentenced Prisoner', 'CONVICTED', 'High Court Judge', 'High Court of Colombo', 'HC-RPT-99')`,
    [testAdmissionId, richInmateId, testPrisonId, `ADM-${testTag}-01`]
  );

  if (testCellId) {
    testCellAssignmentId = await generateCustomId('cell_assignment', pool);
    await pool.query(
      `INSERT INTO cell_assignment (assignment_id, inmate_id, cell_id, assigned_date, assigned_by, status)
       VALUES (?, ?, ?, '2026-01-10', ?, 'ACTIVE')`,
      [testCellAssignmentId, richInmateId, testCellId, staffIdsByRole.PRISON_OFFICER]
    );
  }

  testVisitorId = await generateCustomId('visitor', pool);
  await pool.query(
    `INSERT INTO visitor (visitor_id, visitor_number, full_name, identification_type, identification_number, address, phone, relationship_to_inmate, verification_status, status)
     VALUES (?, ?, 'Sunil Visitor', 'NIC', '197011223344', 'Gampaha', '0771234567', 'Brother', 'VERIFIED', 'ACTIVE')`,
    [testVisitorId, `VTR-${testTag}`]
  );

  testVisitId = await generateCustomId('visit', pool);
  await pool.query(
    `INSERT INTO visit (visit_id, visitor_id, inmate_id, prison_id, visit_type, visit_date, visit_time, visitor_pass_number, visit_status)
     VALUES (?, ?, ?, ?, 'GENERAL', '2026-03-01', '10:00:00', ?, 'COMPLETED')`,
    [testVisitId, testVisitorId, richInmateId, testPrisonId, `PASS-${testTag}`]
  );

  testIncidentId = await generateCustomId('incident', pool);
  await pool.query(
    `INSERT INTO incident (incident_id, incident_code, inmate_id, incident_type, incident_date, incident_time, prison_id, location, description, severity, incident_status, reported_by)
     VALUES (?, ?, ?, 'MINOR_DISPUTE', '2026-03-05', '14:15:00', ?, 'Block A Yard', 'Verbal dispute resolved quickly', 'LOW', 'RESOLVED', ?)`,
    [testIncidentId, `INC-${testTag}`, richInmateId, testPrisonId, staffIdsByRole.PRISON_OFFICER]
  );

  testCaseId = await generateCustomId('courtcase', pool);
  await pool.query(
    `INSERT INTO courtcase (case_id, inmate_id, prison_id, assigned_legal_officer_id, case_number, court_name, case_type, case_category, offence, filing_date, legal_status, case_status, priority)
     VALUES (?, ?, ?, ?, 'CASE-RPT-99', 'Colombo High Court', 'CRIMINAL', 'FELONY', 'Property offence', '2026-01-12', 'CONVICTED', 'ACTIVE', 'MEDIUM')`,
    [testCaseId, richInmateId, testPrisonId, staffIdsByRole.LEGAL_OFFICER]
  );

  testHearingId = await generateCustomId('courthearing', pool);
  await pool.query(
    `INSERT INTO courthearing (hearing_id, hearing_code, case_id, hearing_date, hearing_time, court_name, hearing_type, hearing_status, outcome)
     VALUES (?, ?, ?, '2026-02-20', '09:30:00', 'Colombo High Court', 'REVIEW', 'COMPLETED', 'Adjourned for review')`,
    [testHearingId, `HRG-${testTag}`, testCaseId]
  );

  testLegalDocId = await generateCustomId('legal_document', pool);
  await pool.query(
    `INSERT INTO legal_document (document_id, document_reference, case_id, inmate_id, prison_id, document_type, title, file_name, original_name, file_path, verification_status, uploaded_by)
     VALUES (?, ?, ?, ?, ?, 'WARRANT', 'Committal Warrant RPT', 'warrant_rpt.pdf', 'warrant_rpt.pdf', '/tmp/warrant_rpt.pdf', 'VERIFIED', ?)`,
    [testLegalDocId, `DOC-${testTag}`, testCaseId, richInmateId, testPrisonId, staffIdsByRole.LEGAL_OFFICER]
  );

  testMedicalRecordId = await generateCustomId('medicalrecord', pool);
  await pool.query(
    `INSERT INTO medicalrecord (medical_record_id, record_reference, inmate_id, prison_id, assigned_medical_officer_id, blood_group, allergies, medical_conditions, diagnosis, current_medications, treatment_details, medical_notes, status, last_checkup_date, next_checkup_date, record_date)
     VALUES (?, ?, ?, ?, ?, 'A+', 'Penicillin', 'Mild Hypertension', 'Stage 1 Hypertension', 'Amlodipine 5mg daily', 'Low-sodium diet & BP monitoring', 'Stable vitals', 'ACTIVE', '2026-03-01', '2026-04-01', '2026-03-01')`,
    [testMedicalRecordId, `MED-${testTag}`, richInmateId, testPrisonId, medStaffId]
  );

  testProgramId = await generateCustomId('rehabilitationprogram', pool);
  await pool.query(
    `INSERT INTO rehabilitationprogram (program_id, program_code, prison_id, assigned_officer_id, program_name, program_type, start_date, end_date, capacity, status)
     VALUES (?, ?, ?, ?, 'Vocational Carpentry RPT', 'VOCATIONAL', '2026-01-15', '2026-12-31', 20, 'ACTIVE')`,
    [testProgramId, `PGM-${testTag}`, testPrisonId, staffIdsByRole.PRISON_OFFICER]
  );

  testEnrollmentId = await generateCustomId('programenrollment', pool);
  await pool.query(
    `INSERT INTO programenrollment (enrollment_id, enrollment_code, program_id, inmate_id, prison_id, enrolled_by, enrollment_date, completion_status, overall_progress)
     VALUES (?, ?, ?, ?, ?, ?, '2026-01-20', 'IN_PROGRESS', 'Good attendance')`,
    [testEnrollmentId, `ENR-${testTag}`, testProgramId, richInmateId, testPrisonId, staffIdsByRole.PRISON_OFFICER]
  );

  const loginAs = async (username) => {
    const client = new TestClient(baseUrl);
    await client.getCsrf();
    const res = await client.post('/api/auth/login', { username, password: 'ReportTest#2026' });
    assert.strictEqual(res.status, 200, `Login failed for ${username}: ${JSON.stringify(res.data)}`);
    return client;
  };

  const adminClient = await loginAs(usernames[0]);
  const prisonClient = await loginAs(usernames[1]);
  const legalClient = await loginAs(usernames[2]);
  const medClient = await loginAs(usernames[3]);
  const rehabClient = await loginAs(usernames[4]);

  t.after(async () => {
    await cleanup();
    if (server) await new Promise((resolve) => server.close(resolve));
    const { sessionStore } = require('../src/config/session');
    if (sessionStore && sessionStore.close) sessionStore.close();
    await pool.end();
  });

  await t.test('1. Inmate lookup API returns authorized inmates without breaking prison scope', async () => {
    const res = await adminClient.get(`/api/reports/inmates?search=${testTag}`);
    assert.strictEqual(res.status, 200);
    const list = res.data?.data?.inmates || [];
    assert.ok(list.some(i => i.inmate_id === richInmateId), 'Rich inmate returned in lookup');
    assert.ok(list.some(i => i.inmate_id === sparseInmateId), 'Sparse inmate returned in lookup');
  });

  await t.test('2. Individual Inmate Report (Rich Inmate) generates accurate PDF/XLSX, avoids duplicates, and enforces privacy', async () => {
    const genRes = await adminClient.post('/api/reports/generate', {
      reportType: 'INDIVIDUAL_INMATE_REPORT',
      inmateId: richInmateId,
      fileType: 'PDF'
    });
    assert.strictEqual(genRes.status, 201, JSON.stringify(genRes.data));
    const rep = genRes.data.data;
    createdReportIds.push(rep.reportId);

    assert.ok(rep.title.includes('Kasun ReportRich'));
    assert.ok(rep.title.includes(`INM-${testTag}-01`));
    assert.strictEqual(rep.inmateProfile.inmateId, richInmateId);

    const byKey = Object.fromEntries(rep.sections.map(s => [s.key, s]));
    assert.strictEqual(byKey.admissions.rows.length, 1);
    assert.strictEqual(byKey.visits.rows.length, 1);
    assert.strictEqual(byKey.incidents.rows.length, 1);
    assert.strictEqual(byKey.courtCases.rows.length, 1);
    assert.strictEqual(byKey.courtHearings.rows.length, 1);
    assert.strictEqual(byKey.legalDocuments.rows.length, 1);
    assert.strictEqual(byKey.rehabilitation.rows.length, 1);
    // Confidentiality: SYSTEM_ADMIN must NOT receive inmate medical details
    assert.ok(byKey.medicalRecords.restrictedMessage, 'Medical section restricted for SYSTEM_ADMIN');
    assert.strictEqual(byKey.medicalRecords.rows.length, 0);

    // Check DB record & physical file
    const [[dbRow]] = await pool.query('SELECT * FROM reports WHERE report_id = ?', [rep.reportId]);
    assert.strictEqual(dbRow.status, 'COMPLETED');
    assert.ok(dbRow.file_name);
    createdFiles.push(dbRow.file_name);
    const fullPath = path.join(STORAGE_DIR, dbRow.file_name);
    assert.ok(fs.existsSync(fullPath), 'PDF file exists on disk');
    assert.strictEqual(fs.readFileSync(fullPath).subarray(0, 5).toString(), '%PDF-');

    // Check Download endpoint (PDF + XLSX export)
    const pdfDl = await adminClient.get(`/api/reports/${rep.reportId}/download`, true);
    assert.strictEqual(pdfDl.status, 200);
    assert.strictEqual(pdfDl.buffer.subarray(0, 5).toString(), '%PDF-');

    const xlsxDl = await adminClient.get(`/api/reports/${rep.reportId}/download?format=XLSX`, true);
    assert.strictEqual(xlsxDl.status, 200);
    assert.strictEqual(xlsxDl.buffer.subarray(0, 2).toString(), 'PK');
  });

  await t.test('3. Individual Inmate Report (Prison Officer) shows ONLY prison operational sections', async () => {
    const genRes = await prisonClient.post('/api/reports/generate', {
      reportType: 'INDIVIDUAL_INMATE_REPORT',
      inmateId: sparseInmateId,
      fileType: 'PDF'
    });
    assert.strictEqual(genRes.status, 201);
    const rep = genRes.data.data;
    createdReportIds.push(rep.reportId);

    const [[dbRow]] = await pool.query('SELECT file_name FROM reports WHERE report_id = ?', [rep.reportId]);
    if (dbRow?.file_name) createdFiles.push(dbRow.file_name);

    const byKey = Object.fromEntries(rep.sections.map(s => [s.key, s]));
    assert.strictEqual(byKey.admissions.rows.length, 0);
    assert.strictEqual(byKey.admissions.emptyMessage, 'No records available.');
    assert.ok(byKey.cellAssignments, 'Cell assignments included for PRISON_OFFICER');
    assert.ok(byKey.transfers, 'Transfers included for PRISON_OFFICER');
    assert.ok(byKey.releases, 'Releases included for PRISON_OFFICER');
    assert.ok(byKey.visits, 'Visits included for PRISON_OFFICER');
    assert.ok(byKey.incidents, 'Incidents included for PRISON_OFFICER');
    assert.strictEqual(byKey.courtCases, undefined, 'Court cases excluded from PRISON_OFFICER inmate report');
    assert.strictEqual(byKey.medicalRecords, undefined, 'Medical records excluded from PRISON_OFFICER inmate report');
    assert.strictEqual(byKey.rehabilitation, undefined, 'Rehabilitation excluded from PRISON_OFFICER inmate report');
  });

  await t.test('4. System Admin system-wide & Legal/Sentence/Aggregate reports work and save to DB', async () => {
    for (const rType of ['FULL_SYSTEM_REPORT', 'PRISONER_LIST', 'CELL_OCCUPANCY', 'PRISONER_ADMISSIONS', 'CELL_ASSIGNMENTS', 'RELEASE_RECORDS', 'REHABILITATION_SUMMARY', 'MEDICAL_OVERVIEW', 'LEGAL_DOCUMENTS']) {
      const res = await adminClient.post('/api/reports/generate', {
        reportType: rType,
        prisonId: testPrisonId,
        dateFrom: '2026-01-01',
        dateTo: '2026-12-31',
        fileType: 'PDF'
      });
      assert.strictEqual(res.status, 201, `Report ${rType} failed: ${JSON.stringify(res.data)}`);
      const rep = res.data.data;
      createdReportIds.push(rep.reportId);
      const [[dbRow]] = await pool.query('SELECT file_name, status FROM reports WHERE report_id = ?', [rep.reportId]);
      assert.strictEqual(dbRow.status, 'COMPLETED');
      if (dbRow?.file_name) createdFiles.push(dbRow.file_name);
      if (rType === 'FULL_SYSTEM_REPORT') {
        const medSec = rep.sections.find(s => s.key === 'medicalRecords');
        assert.ok(medSec?.restrictedMessage, 'Medical section restricted in Full System Report for SYSTEM_ADMIN');
      }
      if (rType === 'MEDICAL_OVERVIEW') {
        assert.ok(!rep.columns.includes('Diagnosis') && !rep.columns.includes('Inmate Name'), 'MEDICAL_OVERVIEW exposes aggregate stats only');
      }
    }
  });

  await t.test('5. Legal Officer reports & Individual Inmate Legal Report exclude non-legal records', async () => {
    for (const legalType of ['COURT_CASES', 'LEGAL_DOCUMENTS', 'SENTENCE_SUMMARY']) {
      const lr = await legalClient.post('/api/reports/generate', {
        reportType: legalType,
        dateFrom: '2026-01-01',
        dateTo: '2026-12-31',
        fileType: 'PDF'
      });
      assert.strictEqual(lr.status, 201, `Legal report ${legalType} failed: ${JSON.stringify(lr.data)}`);
      createdReportIds.push(lr.data.data.reportId);
      const [[row]] = await pool.query('SELECT file_name FROM reports WHERE report_id = ?', [lr.data.data.reportId]);
      if (row?.file_name) createdFiles.push(row.file_name);
    }

    const res = await legalClient.post('/api/reports/generate', {
      reportType: 'INDIVIDUAL_INMATE_REPORT',
      inmateId: richInmateId,
      fileType: 'PDF'
    });
    assert.strictEqual(res.status, 201);
    const rep = res.data.data;
    createdReportIds.push(rep.reportId);
    const [[dbRow]] = await pool.query('SELECT file_name FROM reports WHERE report_id = ?', [rep.reportId]);
    if (dbRow?.file_name) createdFiles.push(dbRow.file_name);

    const byKey = Object.fromEntries(rep.sections.map(s => [s.key, s]));
    assert.strictEqual(byKey.courtCases.rows.length, 1);
    assert.strictEqual(byKey.courtHearings.rows.length, 1);
    assert.strictEqual(byKey.legalDocuments.rows.length, 1);
    assert.strictEqual(byKey.legalCustodyAdmissions.rows.length, 1);
    assert.strictEqual(byKey.medicalRecords, undefined, 'Medical records excluded for LEGAL_OFFICER');
    assert.strictEqual(byKey.rehabilitation, undefined, 'Rehab excluded for LEGAL_OFFICER');
    assert.strictEqual(byKey.visits, undefined, 'Visits excluded for LEGAL_OFFICER');
    assert.strictEqual(byKey.incidents, undefined, 'Incidents excluded for LEGAL_OFFICER');
  });

  await t.test('6. Medical Officer Individual & Clinical Reports isolate ONLY medical operations & block Rehab/Admin/Legal/Prison', async () => {
    // Medical Officer blocked from /api/rehabilitation/* and rehab reports
    const medToRehabApi = await medClient.get('/api/rehabilitation/programmes');
    assert.strictEqual(medToRehabApi.status, 403);
    for (const blockedType of ['PROGRAMME_LIST', 'PROGRAMME_ENROLLMENT', 'REHABILITATION_PROGRESS', 'REHABILITATION_SUMMARY']) {
      const denied = await medClient.post('/api/reports/generate', { reportType: blockedType, fileType: 'PDF' });
      assert.strictEqual(denied.status, 403, `Medical Officer must be blocked from ${blockedType}`);
    }

    // Medical Officer Individual Inmate Report returns ONLY medical sections (no admissions/visits/rehab/legal)
    const medInmRes = await medClient.post('/api/reports/generate', {
      reportType: 'INDIVIDUAL_INMATE_REPORT',
      inmateId: richInmateId,
      fileType: 'PDF'
    });
    assert.strictEqual(medInmRes.status, 201);
    const medInmRep = medInmRes.data.data;
    createdReportIds.push(medInmRep.reportId);
    const [[medInmDb]] = await pool.query('SELECT file_name FROM reports WHERE report_id = ?', [medInmRep.reportId]);
    if (medInmDb?.file_name) createdFiles.push(medInmDb.file_name);
    const medByKey = Object.fromEntries(medInmRep.sections.map(s => [s.key, s]));
    assert.strictEqual(medByKey.medicalRecords.rows.length, 1);
    assert.strictEqual(medByKey.admissions, undefined, 'Admissions excluded for MEDICAL_OFFICER');
    assert.strictEqual(medByKey.visits, undefined, 'Visits excluded for MEDICAL_OFFICER');
    assert.strictEqual(medByKey.rehabilitation, undefined, 'Rehabilitation excluded for MEDICAL_OFFICER');
    assert.strictEqual(medByKey.courtCases, undefined, 'Legal excluded for MEDICAL_OFFICER');

    // Non-medical roles CANNOT generate CLINICAL_REPORT or MEDICAL_CHECKUPS
    for (const c of [adminClient, prisonClient, legalClient, rehabClient]) {
      const denied = await c.post('/api/reports/generate', {
        reportType: 'CLINICAL_REPORT',
        inmateId: richInmateId,
        fileType: 'PDF'
      });
      assert.strictEqual(denied.status, 403, 'Non-medical role must be blocked from CLINICAL_REPORT');
    }

    // MEDICAL_OFFICER generates CLINICAL_REPORT and MEDICAL_CHECKUPS
    const checkupRes = await medClient.post('/api/reports/generate', { reportType: 'MEDICAL_CHECKUPS', fileType: 'PDF' });
    assert.strictEqual(checkupRes.status, 201);
    createdReportIds.push(checkupRes.data.data.reportId);
    const [[chkDb]] = await pool.query('SELECT file_name FROM reports WHERE report_id = ?', [checkupRes.data.data.reportId]);
    if (chkDb?.file_name) createdFiles.push(chkDb.file_name);

    const medRes = await medClient.post('/api/reports/generate', {
      reportType: 'CLINICAL_REPORT',
      inmateId: richInmateId,
      subType: 'ALL',
      dateFrom: '2026-01-01',
      dateTo: '2026-12-31',
      fileType: 'PDF'
    });
    assert.strictEqual(medRes.status, 201, JSON.stringify(medRes.data));
    const rep = medRes.data.data;
    createdReportIds.push(rep.reportId);

    assert.strictEqual(rep.generatedByRole, 'MEDICAL_OFFICER');
    assert.strictEqual(rep.prisonId, testPrisonId);
    assert.strictEqual(rep.recordCount, 1);
    assert.ok(rep.sections.length === 1);
    const entryLabels = rep.sections[0].entries.map(([k]) => k);
    assert.ok(entryLabels.includes('Diagnosis'));
    assert.ok(entryLabels.includes('Current Medications'));
    assert.ok(entryLabels.includes('Treatment Details'));
    assert.ok(!entryLabels.includes('Checkup Details'), 'Empty checkup_details should be omitted cleanly');

    const [[dbRow]] = await pool.query('SELECT * FROM reports WHERE report_id = ?', [rep.reportId]);
    assert.strictEqual(dbRow.status, 'COMPLETED');
    assert.strictEqual(dbRow.generated_by_role, 'MEDICAL_OFFICER');
    createdFiles.push(dbRow.file_name);
    const pdfPath = path.join(STORAGE_DIR, dbRow.file_name);
    assert.ok(fs.existsSync(pdfPath));
    assert.strictEqual(fs.readFileSync(pdfPath).subarray(0, 5).toString(), '%PDF-');

    // Download works for MEDICAL_OFFICER (PDF + XLSX + CSV)
    const dlPdf = await medClient.get(`/api/reports/${rep.reportId}/download`, true);
    assert.strictEqual(dlPdf.status, 200);
    assert.strictEqual(dlPdf.buffer.subarray(0, 5).toString(), '%PDF-');

    const dlXlsx = await medClient.get(`/api/reports/${rep.reportId}/download?format=XLSX`, true);
    assert.strictEqual(dlXlsx.status, 200);
    assert.strictEqual(dlXlsx.buffer.subarray(0, 2).toString(), 'PK');

    const dlCsv = await medClient.get(`/api/reports/${rep.reportId}/download?format=CSV`, true);
    assert.strictEqual(dlCsv.status, 200);
    assert.ok(dlCsv.buffer.toString('utf8').includes('Stage 1 Hypertension'));

    // Non-medical roles CANNOT access or download saved clinical report (even SYSTEM_ADMIN)
    for (const c of [adminClient, prisonClient, legalClient, rehabClient]) {
      const viewDenied = await c.get(`/api/reports/${rep.reportId}`);
      assert.strictEqual(viewDenied.status, 404, 'Non-medical role must not read medical clinical report');
      const dlDenied = await c.get(`/api/reports/${rep.reportId}/download`);
      assert.strictEqual(dlDenied.status, 404, 'Non-medical role must not download medical clinical report');
    }
  });

  await t.test('7. Rehabilitation Officer reports isolate ONLY rehabilitation operations & block medical', async () => {
    // Rehabilitation Officer blocked from /api/medical/* and medical reports
    const rehabToMedApi = await rehabClient.get('/api/medical/records');
    assert.strictEqual(rehabToMedApi.status, 403);
    for (const blockedType of ['CLINICAL_REPORT', 'MEDICAL_RECORDS', 'MEDICAL_CHECKUPS', 'TREATMENT_PLANS', 'HEALTH_ALERTS']) {
      const denied = await rehabClient.post('/api/reports/generate', { reportType: blockedType, fileType: 'PDF' });
      assert.strictEqual(denied.status, 403, `Rehab Officer must be blocked from ${blockedType}`);
    }

    // Rehabilitation Officer catalog has NO medical categories
    const typesRes = await rehabClient.get('/api/reports/types');
    assert.strictEqual(typesRes.status, 200);
    const rehabTypes = (typesRes.data?.data?.types || []).map(t => t.value);
    assert.ok(rehabTypes.includes('REHABILITATION_PROGRESS'));
    assert.ok(!rehabTypes.includes('CLINICAL_REPORT') && !rehabTypes.includes('MEDICAL_RECORDS'));

    // Generate REHABILITATION_PROGRESS & INDIVIDUAL_INMATE_REPORT
    const progRepRes = await rehabClient.post('/api/reports/generate', {
      reportType: 'REHABILITATION_PROGRESS',
      fileType: 'PDF'
    });
    assert.strictEqual(progRepRes.status, 201);
    const progRep = progRepRes.data.data;
    createdReportIds.push(progRep.reportId);
    const [[progDb]] = await pool.query('SELECT file_name FROM reports WHERE report_id = ?', [progRep.reportId]);
    if (progDb?.file_name) createdFiles.push(progDb.file_name);

    const inmRes = await rehabClient.post('/api/reports/generate', {
      reportType: 'INDIVIDUAL_INMATE_REPORT',
      inmateId: richInmateId,
      fileType: 'PDF'
    });
    assert.strictEqual(inmRes.status, 201);
    const inmRep = inmRes.data.data;
    createdReportIds.push(inmRep.reportId);
    const [[inmDb]] = await pool.query('SELECT file_name FROM reports WHERE report_id = ?', [inmRep.reportId]);
    if (inmDb?.file_name) createdFiles.push(inmDb.file_name);

    const byKey = Object.fromEntries(inmRep.sections.map(s => [s.key, s]));
    assert.strictEqual(byKey.rehabilitationEnrolments.rows.length, 1);
    assert.strictEqual(byKey.rehabilitationProgress.rows.length, 1);
    assert.strictEqual(byKey.medicalRecords, undefined, 'Medical records excluded for REHABILITATION_OFFICER');
    assert.strictEqual(byKey.courtCases, undefined, 'Legal records excluded for REHABILITATION_OFFICER');
    assert.strictEqual(byKey.admissions, undefined, 'Admissions excluded for REHABILITATION_OFFICER');

    // Medical Officer, Legal Officer, Prison Officer cannot access/download Rehab Officer report
    for (const c of [medClient, legalClient, prisonClient]) {
      const viewDenied = await c.get(`/api/reports/${progRep.reportId}`);
      assert.strictEqual(viewDenied.status, 404);
      const dlDenied = await c.get(`/api/reports/${progRep.reportId}/download`);
      assert.strictEqual(dlDenied.status, 404);
    }
  });
});
