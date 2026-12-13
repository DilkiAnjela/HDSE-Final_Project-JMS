'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateReportPdf } = require('../utils/reportPdfGenerator');
const { generateReportExcel } = require('../utils/reportExcelGenerator');
const { generateNextCode } = require('./idGeneratorService');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const STORAGE_DIR = path.resolve(__dirname, '../../storage/reports');
if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });

// ══════════════════════════════════════════════════════════════
//  REPORT TYPE CATALOG — role-based permissions
// ══════════════════════════════════════════════════════════════
const CLINICAL_REPORT_TYPES = new Set([
  'CLINICAL_REPORT',
  'MEDICAL_RECORDS',
  'MEDICAL_HISTORY_REPORT',
  'MEDICAL_CONDITION_REPORT',
  'DIAGNOSIS_REPORT',
  'TREATMENT_PLANS',
  'MEDICATION_REPORT',
  'MEDICAL_CHECKUPS',
  'UPCOMING_CHECKUPS',
  'OVERDUE_CHECKUPS',
  'HEALTH_ALERTS'
]);

const REHAB_REPORT_TYPES = new Set([
  'PROGRAMME_LIST',
  'PROGRAMME_ENROLLMENT',
  'PROGRAMME_COMPLETIONS',
  'ACTIVE_ENROLMENTS',
  'REHABILITATION_PROGRESS',
  'REHAB_ATTENDANCE_REPORT',
  'PROGRAM_PERFORMANCE_REPORT',
  'SKILLS_ACQUIRED_REPORT',
  'INCOMPLETE_PROGRAMS_REPORT',
  'REHAB_DEPARTMENT_SUMMARY'
]);

const REPORT_CATALOG = {
  SYSTEM_ADMIN: {
    label: 'Administrative Reports',
    types: [
      { value: 'STAFF_ROSTER', label: 'Staff Roster', category: 'Staff Management' },
      { value: 'USER_ACCOUNTS', label: 'User Accounts Summary', category: 'Staff Management' },
      { value: 'PRISON_OVERVIEW', label: 'Prison Overview', category: 'Institution' },
      { value: 'CELL_OCCUPANCY', label: 'Cell Details & Occupancy Report', category: 'Institution' },
      { value: 'PRISONER_STATISTICS', label: 'Prisoner Statistics', category: 'Institution' },
      { value: 'PRISONER_LIST', label: 'Prisoner List Report', category: 'Inmate Reports' },
      { value: 'INDIVIDUAL_INMATE_REPORT', label: 'Individual Inmate Report', category: 'Inmate Reports' },
      { value: 'FULL_SYSTEM_REPORT', label: 'Full Comprehensive Records Report', category: 'Full Reports' },
      { value: 'PRISONER_ADMISSIONS', label: 'Admission Records Report', category: 'Full Reports' },
      { value: 'CELL_ASSIGNMENTS', label: 'Cell Assignments Report', category: 'Full Reports' },
      { value: 'TRANSFER_LOG', label: 'Prison Transfers Report', category: 'Full Reports' },
      { value: 'VISITATION_LOG', label: 'Visit & Visitor Records Report', category: 'Full Reports' },
      { value: 'INCIDENT_LOG', label: 'Incident Records Report', category: 'Full Reports' },
      { value: 'RELEASE_RECORDS', label: 'Release Records Report', category: 'Full Reports' },
      { value: 'COURT_CASES', label: 'Court Cases Summary', category: 'Legal Overview' },
      { value: 'UPCOMING_HEARINGS', label: 'Upcoming Court Hearings', category: 'Legal Overview' },
      { value: 'LEGAL_DOCUMENTS', label: 'Legal Documents Summary', category: 'Legal Overview' },
      { value: 'MEDICAL_OVERVIEW', label: 'Medical Department Summary (Aggregate)', category: 'Medical Overview' },
      { value: 'REHABILITATION_SUMMARY', label: 'Rehabilitation Programmes & Enrolments', category: 'Rehabilitation Overview' },
      { value: 'SYSTEM_ACTIVITY_LOGS', label: 'System Activity Logs', category: 'Security' },
      { value: 'MONTHLY_MANAGEMENT_SUMMARY', label: 'Monthly Management Summary', category: 'Summary' }
    ]
  },
  PRISON_OFFICER: {
    label: 'Operational Reports',
    types: [
      { value: 'PRISONER_LIST', label: 'Prisoner List', category: 'Prisoners' },
      { value: 'INDIVIDUAL_INMATE_REPORT', label: 'Individual Inmate Report', category: 'Inmate Reports' },
      { value: 'PRISONER_ADMISSIONS', label: 'Prisoner Admissions', category: 'Prisoners' },
      { value: 'CELL_OCCUPANCY', label: 'Cell Occupancy Report', category: 'Accommodation' },
      { value: 'CELL_ASSIGNMENTS', label: 'Cell Assignments Report', category: 'Accommodation' },
      { value: 'VISITATION_LOG', label: 'Visitation Log', category: 'Visitors' },
      { value: 'INCIDENT_LOG', label: 'Incident Log', category: 'Security' },
      { value: 'TRANSFER_LOG', label: 'Transfer Log', category: 'Transfers' },
      { value: 'RELEASE_RECORDS', label: 'Release Records Report', category: 'Releases' }
    ]
  },
  LEGAL_OFFICER: {
    label: 'Legal Reports',
    types: [
      { value: 'COURT_CASES', label: 'Court Cases Report', category: 'Cases' },
      { value: 'UPCOMING_HEARINGS', label: 'Upcoming Hearings', category: 'Hearings' },
      { value: 'COMPLETED_HEARINGS', label: 'Completed Hearings', category: 'Hearings' },
      { value: 'LEGAL_DOCUMENTS', label: 'Legal Documents Report', category: 'Documents' },
      { value: 'COURT_ORDERS', label: 'Court Orders', category: 'Documents' },
      { value: 'SENTENCE_SUMMARY', label: 'Sentence & Custody Summary', category: 'Sentencing' },
      { value: 'INDIVIDUAL_INMATE_REPORT', label: 'Individual Inmate Legal Report', category: 'Inmate Reports' }
    ]
  },
  MEDICAL_OFFICER: {
    label: 'Medical Reports',
    types: [
      { value: 'INDIVIDUAL_INMATE_REPORT', label: 'Individual Inmate Clinical Report', category: 'Inmate Clinical Reports' },
      { value: 'MEDICAL_HISTORY_REPORT', label: 'Medical History Report', category: 'Clinical History' },
      { value: 'MEDICAL_CONDITION_REPORT', label: 'Medical Condition Report', category: 'Clinical Conditions' },
      { value: 'DIAGNOSIS_REPORT', label: 'Diagnosis Report', category: 'Clinical Diagnoses' },
      { value: 'TREATMENT_PLANS', label: 'Treatment Report', category: 'Treatments & Medications' },
      { value: 'MEDICATION_REPORT', label: 'Medication Report', category: 'Treatments & Medications' },
      { value: 'MEDICAL_CHECKUPS', label: 'Medical Checkup Report', category: 'Checkups & Schedules' },
      { value: 'UPCOMING_CHECKUPS', label: 'Upcoming Checkup Report', category: 'Checkups & Schedules' },
      { value: 'OVERDUE_CHECKUPS', label: 'Overdue Checkup Report', category: 'Checkups & Schedules' },
      { value: 'CLINICAL_REPORT', label: 'Medical Department Summary Report', category: 'Department Summary' },
      { value: 'MEDICAL_RECORDS', label: 'Prisoner Medical Records & Diagnoses', category: 'Clinical Records' },
      { value: 'HEALTH_ALERTS', label: 'Clinical Alerts & Conditions', category: 'Clinical Care' }
    ]
  },
  REHABILITATION_OFFICER: {
    label: 'Rehabilitation Reports',
    types: [
      { value: 'INDIVIDUAL_INMATE_REPORT', label: 'Individual Inmate Rehabilitation Report', category: 'Inmate Rehabilitation' },
      { value: 'PROGRAMME_LIST', label: 'Rehabilitation Program Report', category: 'Programmes' },
      { value: 'PROGRAMME_ENROLLMENT', label: 'Program Enrollment Report', category: 'Enrolments' },
      { value: 'REHAB_ATTENDANCE_REPORT', label: 'Inmate Attendance Report', category: 'Attendance & Progress' },
      { value: 'REHABILITATION_PROGRESS', label: 'Rehabilitation Progress Report', category: 'Attendance & Progress' },
      { value: 'PROGRAM_PERFORMANCE_REPORT', label: 'Program Performance Report', category: 'Performance' },
      { value: 'PROGRAMME_COMPLETIONS', label: 'Program Completion Report', category: 'Completions & Skills' },
      { value: 'SKILLS_ACQUIRED_REPORT', label: 'Skills Acquired Report', category: 'Completions & Skills' },
      { value: 'INCOMPLETE_PROGRAMS_REPORT', label: 'Incomplete Program Report', category: 'Enrolments' },
      { value: 'REHAB_DEPARTMENT_SUMMARY', label: 'Rehabilitation Department Summary Report', category: 'Department Summary' },
      { value: 'ACTIVE_ENROLMENTS', label: 'Active Enrolments Report', category: 'Enrolments' }
    ]
  }
};

// ══════════════════════════════════════════════════════════════
//  GET REPORT TYPES FOR ROLE
// ══════════════════════════════════════════════════════════════
function getReportTypesForRole(role) {
  const catalog = REPORT_CATALOG[role];
  if (!catalog) return null;
  return catalog;
}

// ══════════════════════════════════════════════════════════════
//  RESOLVE PRISON ID FROM AUTH USER
// ══════════════════════════════════════════════════════════════
async function resolvePrisonId(authUser) {
  if (authUser.role === 'SYSTEM_ADMIN') return null;
  if (authUser.staffId) {
    const [rows] = await pool.query('SELECT prison_id FROM staff WHERE staff_id = ?', [authUser.staffId]);
    if (rows.length && rows[0].prison_id) return rows[0].prison_id;
  }
  const err = new Error('Access denied. Staff member is not assigned to an active prison facility.');
  err.statusCode = 403;
  throw err;
}

async function getInmatesForReport(authUser, { search = '', prisonId: requestedPrisonId = null, limit = 250 } = {}) {
  let effectivePrisonId = await resolvePrisonId(authUser);
  if (authUser.role === 'SYSTEM_ADMIN' && requestedPrisonId) {
    effectivePrisonId = requestedPrisonId;
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 250, 1), 500);
  const where = [];
  const params = [];

  if (effectivePrisonId) {
    where.push('i.prison_id = ?');
    params.push(effectivePrisonId);
  }
  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    where.push('(i.inmate_number LIKE ? OR i.full_name LIKE ? OR i.first_name LIKE ? OR i.last_name LIKE ? OR i.NIC LIKE ?)');
    params.push(term, term, term, term, term);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT
      i.inmate_id, i.inmate_number,
      COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(COALESCE(i.first_name, ''), ' ', COALESCE(i.last_name, ''))) AS full_name,
      i.NIC, DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth, i.gender,
      DATE_FORMAT(i.admission_date, '%Y-%m-%d') AS admission_date,
      i.legal_status, i.inmate_status, i.prison_id, p.prison_name,
      c.cell_number, c.block
     FROM inmate i
     JOIN prison p ON i.prison_id = p.prison_id
     LEFT JOIN cell c ON i.cell_id = c.cell_id
     ${whereSql}
     ORDER BY i.inmate_number ASC
     LIMIT ?`,
    [...params, safeLimit]
  );
  return rows;
}

function buildMedicalWhere({ prisonId, inmateId, medicalRecordId, bloodGroup, medicalCondition, startDate, endDate }, extra = []) {
  const where = ['m.prison_id = ?', ...extra];
  const params = [prisonId];
  if (inmateId) { where.push('m.inmate_id = ?'); params.push(inmateId); }
  if (medicalRecordId) { where.push('m.medical_record_id = ?'); params.push(medicalRecordId); }
  if (bloodGroup) { where.push('m.blood_group = ?'); params.push(bloodGroup); }
  if (medicalCondition && String(medicalCondition).trim()) {
    const cond = `%${String(medicalCondition).trim()}%`;
    where.push('(m.medical_conditions LIKE ? OR m.diagnosis LIKE ? OR m.allergies LIKE ?)');
    params.push(cond, cond, cond);
  }
  if (startDate) { where.push('m.record_date >= ?'); params.push(startDate); }
  if (endDate) { where.push('m.record_date <= ?'); params.push(endDate); }
  return { where, params };
}

function buildRehabWhere({ prisonId, inmateId, programId, enrollmentId, programType, enrollmentStatus, completionStatus, startDate, endDate }, extra = []) {
  const where = ['pe.prison_id = ?', ...extra];
  const params = [prisonId];
  if (inmateId) { where.push('pe.inmate_id = ?'); params.push(inmateId); }
  if (programId) { where.push('pe.program_id = ?'); params.push(programId); }
  if (enrollmentId) { where.push('pe.enrollment_id = ?'); params.push(enrollmentId); }
  if (programType) { where.push('rp.program_type = ?'); params.push(programType); }
  const effectiveStatus = completionStatus || enrollmentStatus;
  if (effectiveStatus) { where.push('pe.completion_status = ?'); params.push(effectiveStatus); }
  if (startDate) { where.push('pe.enrollment_date >= ?'); params.push(startDate); }
  if (endDate) { where.push('pe.enrollment_date <= ?'); params.push(endDate); }
  return { where, params };
}

// ══════════════════════════════════════════════════════════════
//  DATA RETRIEVAL ENGINES — one per report type
// ══════════════════════════════════════════════════════════════
const dataEngines = {

  // ─── SYSTEM ADMIN ───
  async STAFF_ROSTER({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('s.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('s.date_joined >= ?'); params.push(startDate); }
    if (endDate) { where.push('s.date_joined <= ?'); params.push(endDate); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT s.staff_number, s.full_name, s.NIC, s.gender, s.designation, s.department,
              s.phone, s.email, s.date_joined, s.status, p.prison_name
       FROM staff s LEFT JOIN prison p ON s.prison_id = p.prison_id ${whereSql}
       ORDER BY s.full_name`, params
    );
    return {
      title: 'Staff Roster Report',
      columns: ['Staff No', 'Full Name', 'NIC', 'Gender', 'Designation', 'Department', 'Phone', 'Prison', 'Date Joined', 'Status'],
      keys: ['staff_number', 'full_name', 'NIC', 'gender', 'designation', 'department', 'phone', 'prison_name', 'date_joined', 'status'],
      rows,
      summary: { totalStaff: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length, inactive: rows.filter(r => r.status !== 'ACTIVE').length }
    };
  },

  async USER_ACCOUNTS({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('s.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('u.created_at >= ?'); params.push(startDate); }
    if (endDate) { where.push('u.created_at <= ?'); params.push(endDate); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled,
              u.last_login, u.created_at, s.full_name, s.staff_number, p.prison_name
       FROM useraccount u
       LEFT JOIN staff s ON u.staff_id = s.staff_id
       LEFT JOIN prison p ON s.prison_id = p.prison_id ${whereSql}
       ORDER BY u.created_at DESC`, params
    );
    return {
      title: 'User Accounts Summary Report',
      columns: ['Username', 'Full Name', 'Role', 'Status', '2FA', 'Last Login', 'Created', 'Prison'],
      keys: ['username', 'full_name', 'role', 'account_status', 'two_factor_enabled', 'last_login', 'created_at', 'prison_name'],
      rows,
      summary: { totalAccounts: rows.length, active: rows.filter(r => r.account_status === 'ACTIVE').length, locked: rows.filter(r => r.account_status === 'LOCKED').length }
    };
  },

  async PRISON_OVERVIEW() {
    const [rows] = await pool.query(
      `SELECT p.prison_code, p.prison_name, p.prison_type, p.address, p.district,
              p.contact_number, p.capacity, p.status,
              COALESCE(ic.inmate_count, 0) AS current_population
       FROM prison p
       LEFT JOIN (SELECT prison_id, COUNT(*) AS inmate_count FROM inmate WHERE inmate_status = 'ACTIVE' GROUP BY prison_id) ic ON p.prison_id = ic.prison_id
       ORDER BY p.prison_name`
    );
    return {
      title: 'Prison Overview Report',
      columns: ['Code', 'Prison Name', 'Type', 'District', 'Capacity', 'Population', 'Contact', 'Status'],
      keys: ['prison_code', 'prison_name', 'prison_type', 'district', 'capacity', 'current_population', 'contact_number', 'status'],
      rows,
      summary: { totalPrisons: rows.length, totalCapacity: rows.reduce((s, r) => s + (r.capacity || 0), 0), totalPopulation: rows.reduce((s, r) => s + (r.current_population || 0), 0) }
    };
  },

  async PRISONER_STATISTICS({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('i.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('i.admission_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('i.admission_date <= ?'); params.push(endDate); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT i.inmate_number, i.full_name, i.gender, i.date_of_birth, i.nationality,
              i.admission_date, i.legal_status, i.inmate_status, p.prison_name
       FROM inmate i LEFT JOIN prison p ON i.prison_id = p.prison_id ${whereSql}
       ORDER BY i.admission_date DESC`, params
    );
    return {
      title: 'Prisoner Statistics Report',
      columns: ['Inmate No', 'Full Name', 'Gender', 'DOB', 'Nationality', 'Admission', 'Legal Status', 'Status', 'Prison'],
      keys: ['inmate_number', 'full_name', 'gender', 'date_of_birth', 'nationality', 'admission_date', 'legal_status', 'inmate_status', 'prison_name'],
      rows,
      summary: { totalPrisoners: rows.length, active: rows.filter(r => r.inmate_status === 'ACTIVE').length, released: rows.filter(r => r.inmate_status === 'RELEASED').length }
    };
  },

  async SYSTEM_ACTIVITY_LOGS({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('s.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('a.created_at >= ?'); params.push(startDate); }
    if (endDate) { where.push('a.created_at <= ?'); params.push(endDate + ' 23:59:59'); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT a.log_id, a.action_type, a.ip_address, a.created_at,
              u.username, u.role, s.full_name
       FROM audit_logs a
       LEFT JOIN useraccount u ON a.user_id = u.user_id
       LEFT JOIN staff s ON u.staff_id = s.staff_id
       ${whereSql}
       ORDER BY a.created_at DESC LIMIT 500`, params
    );
    return {
      title: 'System Activity Logs Report',
      columns: ['Log ID', 'Action', 'Username', 'Full Name', 'Role', 'IP Address', 'Date'],
      keys: ['log_id', 'action_type', 'username', 'full_name', 'role', 'ip_address', 'created_at'],
      rows,
      summary: { totalEntries: rows.length }
    };
  },

  async MONTHLY_MANAGEMENT_SUMMARY({ prisonId, startDate, endDate }) {
    const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];
    const pWhere = prisonId ? 'AND prison_id = ?' : '';
    const pParams = prisonId ? [prisonId] : [];

    const [[{ totalInmates }]] = await pool.query(`SELECT COUNT(*) AS totalInmates FROM inmate WHERE inmate_status = 'ACTIVE' ${pWhere}`, pParams);
    const [[{ newAdmissions }]] = await pool.query(`SELECT COUNT(*) AS newAdmissions FROM admission WHERE admission_date BETWEEN ? AND ? ${pWhere}`, [start, end, ...pParams]);
    const [[{ totalStaff }]] = await pool.query(`SELECT COUNT(*) AS totalStaff FROM staff WHERE status = 'ACTIVE' ${pWhere}`, pParams);
    const [[{ totalIncidents }]] = await pool.query(`SELECT COUNT(*) AS totalIncidents FROM incident WHERE incident_date BETWEEN ? AND ? ${pWhere}`, [start, end, ...pParams]);
    const [[{ totalVisits }]] = await pool.query(`SELECT COUNT(*) AS totalVisits FROM visit WHERE visit_date BETWEEN ? AND ? ${pWhere}`, [start, end, ...pParams]);
    const [[{ totalTransfers }]] = await pool.query(`SELECT COUNT(*) AS totalTransfers FROM prison_transfer WHERE created_at BETWEEN ? AND ? ${prisonId ? 'AND (from_prison_id = ? OR to_prison_id = ?)' : ''}`, [start, `${end} 23:59:59`, ...(prisonId ? [prisonId, prisonId] : [])]);

    const rows = [
      { metric: 'Active Inmates', value: Number(totalInmates) || 0 },
      { metric: 'New Admissions', value: Number(newAdmissions) || 0 },
      { metric: 'Active Staff', value: Number(totalStaff) || 0 },
      { metric: 'Incidents Reported', value: Number(totalIncidents) || 0 },
      { metric: 'Visits Recorded', value: Number(totalVisits) || 0 },
      { metric: 'Transfers Processed', value: Number(totalTransfers) || 0 }
    ];
    return {
      title: `Monthly Management Summary (${start} to ${end})`,
      columns: ['Metric', 'Value'],
      keys: ['metric', 'value'],
      rows,
      summary: { period: `${start} to ${end}`, totalInmates: Number(totalInmates) || 0, newAdmissions: Number(newAdmissions) || 0, totalIncidents: Number(totalIncidents) || 0 }
    };
  },

  // ─── PRISON OFFICER ───
  async PRISONER_LIST({ prisonId, startDate, endDate }) {
    const where = ['i.prison_id = ?'];
    const params = [prisonId];
    if (startDate) { where.push('i.admission_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('i.admission_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT i.inmate_number, i.full_name, i.gender, i.date_of_birth, i.admission_date,
              i.legal_status, i.inmate_status, c.block, c.cell_number
       FROM inmate i LEFT JOIN cell_assignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
       LEFT JOIN cell c ON ca.cell_id = c.cell_id
       WHERE ${where.join(' AND ')}
       ORDER BY i.full_name`, params
    );
    return {
      title: 'Prisoner List Report',
      columns: ['Inmate No', 'Full Name', 'Gender', 'DOB', 'Admission Date', 'Legal Status', 'Status', 'Block', 'Cell'],
      keys: ['inmate_number', 'full_name', 'gender', 'date_of_birth', 'admission_date', 'legal_status', 'inmate_status', 'block', 'cell_number'],
      rows,
      summary: { totalPrisoners: rows.length, active: rows.filter(r => r.inmate_status === 'ACTIVE').length }
    };
  },

  async PRISONER_ADMISSIONS({ prisonId, startDate, endDate }) {
    const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];
    const where = ['a.admission_date BETWEEN ? AND ?'];
    const params = [start, end];
    if (prisonId) {
      where.push('a.prison_id = ?');
      params.push(prisonId);
    }
    const [rows] = await pool.query(
      `SELECT a.admission_id, a.admission_number, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS full_name,
              DATE_FORMAT(a.admission_date, '%Y-%m-%d') AS admission_date,
              a.admission_type, a.legal_status,
              COALESCE(a.committing_authority, '—') AS committing_authority,
              COALESCE(a.court_name, '—') AS court_name,
              COALESCE(a.case_number, '—') AS case_number,
              p.prison_name
       FROM admission a
       JOIN inmate i ON a.inmate_id = i.inmate_id
       LEFT JOIN prison p ON a.prison_id = p.prison_id
       WHERE ${where.join(' AND ')}
       ORDER BY a.admission_date DESC, a.admission_time DESC`,
      params
    );
    return {
      title: 'Prisoner Admissions Report',
      columns: ['Admission ID', 'Admission No', 'Inmate No', 'Full Name', 'Date', 'Type', 'Legal Status', 'Court', 'Case No', 'Prison'],
      keys: ['admission_id', 'admission_number', 'inmate_number', 'full_name', 'admission_date', 'admission_type', 'legal_status', 'court_name', 'case_number', 'prison_name'],
      rows,
      summary: { totalAdmissions: rows.length }
    };
  },

  async CELL_OCCUPANCY({ prisonId }) {
    const where = [];
    const params = [];
    if (prisonId) {
      where.push('c.prison_id = ?');
      params.push(prisonId);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT c.cell_id, p.prison_name, c.block, c.cell_number, c.cell_type, c.capacity, c.status,
              COUNT(ca.assignment_id) AS current_occupancy
       FROM cell c
       LEFT JOIN prison p ON c.prison_id = p.prison_id
       LEFT JOIN cell_assignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
       ${whereSql}
       GROUP BY c.cell_id, p.prison_name, c.block, c.cell_number, c.cell_type, c.capacity, c.status
       ORDER BY p.prison_name, c.block, c.cell_number`,
      params
    );
    return {
      title: 'Cell Occupancy Report',
      columns: ['Prison', 'Block', 'Cell No', 'Type', 'Capacity', 'Current', 'Status'],
      keys: ['prison_name', 'block', 'cell_number', 'cell_type', 'capacity', 'current_occupancy', 'status'],
      rows,
      summary: {
        totalCells: rows.length,
        totalCapacity: rows.reduce((s, r) => s + (r.capacity || 0), 0),
        totalOccupied: rows.reduce((s, r) => s + Number(r.current_occupancy || 0), 0)
      }
    };
  },

  async VISITATION_LOG({ prisonId, startDate, endDate }) {
    const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];
    const where = ['v.visit_date BETWEEN ? AND ?'];
    const params = [start, end];
    if (prisonId) {
      where.push('v.prison_id = ?');
      params.push(prisonId);
    }
    const [rows] = await pool.query(
      `SELECT v.visit_id, v.visit_type, DATE_FORMAT(v.visit_date, '%Y-%m-%d') AS visit_date,
              v.visit_time, v.visitor_pass_number, v.visit_status,
              v.check_in_time, v.check_out_time,
              vis.full_name AS visitor_name, vis.relationship_to_inmate,
              i.inmate_number, COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name
       FROM visit v
       JOIN visitor vis ON v.visitor_id = vis.visitor_id
       JOIN inmate i ON v.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY v.visit_date DESC, v.visit_time DESC`,
      params
    );
    return {
      title: 'Visitation Log Report',
      columns: ['Visit ID', 'Type', 'Date', 'Time', 'Visitor', 'Relationship', 'Inmate No', 'Inmate Name', 'Status', 'Pass No'],
      keys: ['visit_id', 'visit_type', 'visit_date', 'visit_time', 'visitor_name', 'relationship_to_inmate', 'inmate_number', 'inmate_name', 'visit_status', 'visitor_pass_number'],
      rows,
      summary: { totalVisits: rows.length }
    };
  },

  async ROLL_CALL_REPORT() {
    return {
      title: 'Roll Call Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Roll call entity has been removed from the system.' }
    };
  },

  async INCIDENT_LOG({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('inc.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('inc.incident_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('inc.incident_date <= ?'); params.push(endDate); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT inc.incident_id, inc.incident_code, inc.incident_type,
              DATE_FORMAT(inc.incident_date, '%Y-%m-%d') AS incident_date,
              inc.incident_time, inc.location, inc.severity, inc.incident_status,
              i.inmate_number, COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name
       FROM incident inc
       LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
       ${whereSql}
       ORDER BY inc.incident_date DESC, inc.incident_time DESC`,
      params
    );
    return {
      title: 'Incident Log Report',
      columns: ['ID', 'Type', 'Date', 'Time', 'Location', 'Severity', 'Status', 'Inmate No', 'Inmate Name'],
      keys: ['incident_id', 'incident_type', 'incident_date', 'incident_time', 'location', 'severity', 'incident_status', 'inmate_number', 'inmate_name'],
      rows,
      summary: { totalIncidents: rows.length, high: rows.filter(r => r.severity === 'HIGH' || r.severity === 'CRITICAL').length }
    };
  },

  async TRANSFER_LOG({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('(pt.from_prison_id = ? OR pt.to_prison_id = ?)'); params.push(prisonId, prisonId); }
    if (startDate) { where.push('pt.request_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('pt.request_date <= ?'); params.push(endDate); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT pt.transfer_id, pt.transfer_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              pf.prison_name AS from_prison, pto.prison_name AS to_prison,
              pt.transfer_status, pt.priority, pt.transfer_reason,
              DATE_FORMAT(pt.request_date, '%Y-%m-%d') AS request_date
       FROM prison_transfer pt
       JOIN inmate i ON pt.inmate_id = i.inmate_id
       LEFT JOIN prison pf ON pt.from_prison_id = pf.prison_id
       LEFT JOIN prison pto ON pt.to_prison_id = pto.prison_id
       ${whereSql}
       ORDER BY pt.request_date DESC, pt.created_at DESC`,
      params
    );
    return {
      title: 'Transfer Log Report',
      columns: ['Transfer ID', 'Reference', 'Inmate No', 'Inmate Name', 'From Prison', 'To Prison', 'Status', 'Reason', 'Request Date'],
      keys: ['transfer_id', 'transfer_reference', 'inmate_number', 'inmate_name', 'from_prison', 'to_prison', 'transfer_status', 'transfer_reason', 'request_date'],
      rows,
      summary: { totalTransfers: rows.length, pending: rows.filter(r => r.transfer_status === 'PENDING').length }
    };
  },

  // ─── LEGAL OFFICER ───
  async COURT_CASES({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('c.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('c.created_at >= ?'); params.push(startDate); }
    if (endDate) { where.push('c.created_at <= ?'); params.push(endDate + ' 23:59:59'); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT c.case_id, c.case_number, c.court_name, c.case_type, c.case_status, c.priority,
              c.filing_date, i.inmate_number, i.full_name AS inmate_name
       FROM courtcase c JOIN inmate i ON c.inmate_id = i.inmate_id ${whereSql}
       ORDER BY c.filing_date DESC`, params
    );
    return {
      title: 'Court Cases Report',
      columns: ['Case ID', 'Case No', 'Court', 'Type', 'Status', 'Priority', 'Filing Date', 'Inmate No', 'Inmate Name'],
      keys: ['case_id', 'case_number', 'court_name', 'case_type', 'case_status', 'priority', 'filing_date', 'inmate_number', 'inmate_name'],
      rows,
      summary: { totalCases: rows.length, open: rows.filter(r => r.case_status !== 'CLOSED' && r.case_status !== 'ARCHIVED').length }
    };
  },

  async UPCOMING_HEARINGS({ prisonId }) {
    const where = ['h.hearing_status = \'SCHEDULED\'', 'h.hearing_date >= CURDATE()'];
    const params = [];
    if (prisonId) { where.push('c.prison_id = ?'); params.push(prisonId); }
    const [rows] = await pool.query(
      `SELECT h.hearing_id, h.hearing_date, h.hearing_time, h.court_name, h.hearing_type,
              c.case_number, i.inmate_number, i.full_name AS inmate_name
       FROM courthearing h JOIN courtcase c ON h.case_id = c.case_id
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY h.hearing_date ASC, h.hearing_time ASC`, params
    );
    return {
      title: 'Upcoming Hearings Report',
      columns: ['Hearing ID', 'Date', 'Time', 'Court', 'Type', 'Case No', 'Inmate No', 'Inmate Name'],
      keys: ['hearing_id', 'hearing_date', 'hearing_time', 'court_name', 'hearing_type', 'case_number', 'inmate_number', 'inmate_name'],
      rows,
      summary: { totalUpcoming: rows.length }
    };
  },

  async COMPLETED_HEARINGS({ prisonId, startDate, endDate }) {
    const where = ['h.hearing_status = \'COMPLETED\''];
    const params = [];
    if (prisonId) { where.push('c.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('h.hearing_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('h.hearing_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT h.hearing_id, h.hearing_date, h.hearing_time, h.court_name, h.hearing_type, h.outcome,
              c.case_number, i.inmate_number, i.full_name AS inmate_name
       FROM courthearing h JOIN courtcase c ON h.case_id = c.case_id
       JOIN inmate i ON c.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY h.hearing_date DESC`, params
    );
    return {
      title: 'Completed Hearings Report',
      columns: ['Hearing ID', 'Date', 'Time', 'Court', 'Type', 'Outcome', 'Case No', 'Inmate No', 'Inmate Name'],
      keys: ['hearing_id', 'hearing_date', 'hearing_time', 'court_name', 'hearing_type', 'outcome', 'case_number', 'inmate_number', 'inmate_name'],
      rows,
      summary: { totalCompleted: rows.length }
    };
  },

  async COURT_ORDERS({ prisonId, startDate, endDate }) {
    const where = ["d.document_type IN ('COURT_ORDER', 'BAIL_ORDER', 'WARRANT')"];
    const params = [];
    if (prisonId) { where.push('d.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('d.created_at >= ?'); params.push(startDate); }
    if (endDate) { where.push('d.created_at <= ?'); params.push(endDate + ' 23:59:59'); }
    const [rows] = await pool.query(
      `SELECT d.document_id, d.document_reference, d.document_type, d.title,
              d.verification_status, d.created_at, i.inmate_number, i.full_name AS inmate_name
       FROM legal_document d JOIN inmate i ON d.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY d.created_at DESC`, params
    );
    return {
      title: 'Court Orders Report',
      columns: ['Doc ID', 'Reference', 'Type', 'Title', 'Verification', 'Date', 'Inmate No', 'Inmate Name'],
      keys: ['document_id', 'document_reference', 'document_type', 'title', 'verification_status', 'created_at', 'inmate_number', 'inmate_name'],
      rows,
      summary: { totalOrders: rows.length, pending: rows.filter(r => r.verification_status === 'PENDING_REVIEW').length }
    };
  },

  async SENTENCE_SUMMARY({ prisonId }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('i.prison_id = ?'); params.push(prisonId); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS full_name,
              i.legal_status, DATE_FORMAT(i.admission_date, '%Y-%m-%d') AS admission_date,
              c.case_number, c.case_type, c.case_status, COALESCE(c.bail_status, '—') AS bail_status,
              DATE_FORMAT(c.sentence_start_date, '%Y-%m-%d') AS sentence_start_date,
              DATE_FORMAT(COALESCE(r.sentence_completion_date, c.sentence_end_date), '%Y-%m-%d') AS sentence_completion_date,
              r.release_type
       FROM inmate i
       LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id
       LEFT JOIN releases r ON i.inmate_id = r.inmate_id
       ${whereSql}
       ORDER BY i.full_name`, params
    );
    return {
      title: 'Sentence & Custody Summary Report',
      columns: ['Inmate No', 'Full Name', 'Legal Status', 'Admission', 'Case No', 'Case Type', 'Bail', 'Sentence Start', 'Completion', 'Release Type'],
      keys: ['inmate_number', 'full_name', 'legal_status', 'admission_date', 'case_number', 'case_type', 'bail_status', 'sentence_start_date', 'sentence_completion_date', 'release_type'],
      rows,
      summary: { totalRecords: rows.length }
    };
  },

  async LEGAL_DOCUMENTS({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('d.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('d.created_at >= ?'); params.push(startDate); }
    if (endDate) { where.push('d.created_at <= ?'); params.push(endDate + ' 23:59:59'); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT d.document_id, d.document_reference, d.document_type, d.title,
              d.verification_status, c.case_number, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              DATE_FORMAT(d.created_at, '%Y-%m-%d') AS uploaded_date
       FROM legal_document d
       JOIN inmate i ON d.inmate_id = i.inmate_id
       LEFT JOIN courtcase c ON d.case_id = c.case_id
       ${whereSql}
       ORDER BY d.created_at DESC`,
      params
    );
    return {
      title: 'Legal Documents & Verification Report',
      columns: ['Doc ID', 'Reference', 'Type', 'Title', 'Verification', 'Case No', 'Inmate No', 'Inmate Name', 'Uploaded Date'],
      keys: ['document_id', 'document_reference', 'document_type', 'title', 'verification_status', 'case_number', 'inmate_number', 'inmate_name', 'uploaded_date'],
      rows,
      summary: {
        totalDocuments: rows.length,
        verified: rows.filter(r => r.verification_status === 'VERIFIED').length,
        pending: rows.filter(r => r.verification_status === 'PENDING_REVIEW' || r.verification_status === 'PENDING').length
      }
    };
  },

  async MEDICAL_OVERVIEW({ prisonId, startDate, endDate }) {
    // Non-confidential aggregate statistics by prison for System Admin oversight (zero patient identities/diagnoses)
    const where = [];
    const whereParams = [];
    if (prisonId) { where.push('p.prison_id = ?'); whereParams.push(prisonId); }
    const dateClauses = [];
    const dateParams = [];
    if (startDate) { dateClauses.push('m.record_date >= ?'); dateParams.push(startDate); }
    if (endDate) { dateClauses.push('m.record_date <= ?'); dateParams.push(endDate); }
    const dateJoin = dateClauses.length ? ` AND ${dateClauses.join(' AND ')}` : '';
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT p.prison_code, p.prison_name,
              COUNT(m.medical_record_id) AS total_records,
              SUM(CASE WHEN m.status = 'ACTIVE' THEN 1 ELSE 0 END) AS active_cases,
              SUM(CASE WHEN m.status = 'MONITORED' THEN 1 ELSE 0 END) AS monitored_cases,
              SUM(CASE WHEN m.status = 'ARCHIVED' THEN 1 ELSE 0 END) AS archived_cases
       FROM prison p
       LEFT JOIN medicalrecord m ON p.prison_id = m.prison_id${dateJoin}
       ${whereSql}
       GROUP BY p.prison_id, p.prison_code, p.prison_name
       ORDER BY p.prison_name ASC`,
      [...dateParams, ...whereParams]
    );
    return {
      title: 'Medical Department Aggregate Statistics Report',
      columns: ['Prison Code', 'Prison Name', 'Total Medical Records', 'Active Cases', 'Monitored Cases', 'Archived Cases'],
      keys: ['prison_code', 'prison_name', 'total_records', 'active_cases', 'monitored_cases', 'archived_cases'],
      rows,
      summary: {
        institutions: rows.length,
        totalRecords: rows.reduce((s, r) => s + Number(r.total_records || 0), 0),
        activeCases: rows.reduce((s, r) => s + Number(r.active_cases || 0), 0),
        monitoredCases: rows.reduce((s, r) => s + Number(r.monitored_cases || 0), 0)
      }
    };
  },

  async LEGAL_AID_ALLOCATION() {
    return {
      title: 'Legal Aid Allocation Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  // ─── MEDICAL OFFICER ───
  async MEDICAL_RECORDS({ prisonId, startDate, endDate }) {
    const where = ['m.prison_id = ?'];
    const params = [prisonId];
    if (startDate) { where.push('m.record_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('m.record_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              m.blood_group, COALESCE(m.diagnosis, '—') AS diagnosis,
              COALESCE(m.medical_conditions, 'None') AS medical_conditions,
              DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date, m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.record_date DESC, m.updated_at DESC`,
      params
    );
    return {
      title: 'Prisoner Medical Records Report',
      columns: ['Record ID', 'Reference', 'Inmate No', 'Inmate Name', 'Blood', 'Diagnosis', 'Conditions', 'Date', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'blood_group', 'diagnosis', 'medical_conditions', 'record_date', 'status'],
      rows,
      summary: {
        totalRecords: rows.length,
        active: rows.filter(r => r.status === 'ACTIVE').length,
        monitored: rows.filter(r => r.status === 'MONITORED').length,
        archived: rows.filter(r => r.status === 'ARCHIVED').length
      }
    };
  },

  async TREATMENT_PLANS({ prisonId, startDate, endDate }) {
    const where = [
      'm.prison_id = ?',
      "((m.treatment_details IS NOT NULL AND TRIM(m.treatment_details) <> '') OR (m.current_medications IS NOT NULL AND TRIM(m.current_medications) <> ''))"
    ];
    const params = [prisonId];
    if (startDate) { where.push('m.record_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('m.record_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(m.treatment_details, '—') AS treatment_details,
              COALESCE(m.current_medications, '—') AS current_medications,
              DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
              m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.updated_at DESC`,
      params
    );
    return {
      title: 'Active Treatments & Medications Report',
      columns: ['Record ID', 'Reference', 'Inmate No', 'Inmate Name', 'Treatment Plan', 'Medications', 'Next Review', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'treatment_details', 'current_medications', 'next_checkup_date', 'status'],
      rows,
      summary: {
        totalTreatmentPlans: rows.length,
        activeCases: rows.filter(r => r.status === 'ACTIVE').length
      }
    };
  },

  async HEALTH_ALERTS({ prisonId, startDate, endDate }) {
    const where = [
      'm.prison_id = ?',
      "m.status IN ('ACTIVE', 'MONITORED')",
      "((m.next_checkup_date IS NOT NULL AND m.next_checkup_date <= CURDATE()) OR (m.allergies IS NOT NULL AND TRIM(m.allergies) <> '') OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%acute%' OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%severe%' OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%hypertension%' OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%asthma%' OR LOWER(COALESCE(m.medical_conditions, '')) LIKE '%diabetes%')"
    ];
    const params = [prisonId];
    if (startDate) { where.push('m.record_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('m.record_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(m.allergies, 'None') AS allergies,
              COALESCE(m.medical_conditions, 'None') AS medical_conditions,
              DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
              m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY (m.next_checkup_date IS NULL) ASC, m.next_checkup_date ASC`,
      params
    );
    return {
      title: 'Clinical Alerts & Due Reviews Report',
      columns: ['Record ID', 'Inmate No', 'Inmate Name', 'Allergies', 'Conditions', 'Next Review', 'Status'],
      keys: ['medical_record_id', 'inmate_number', 'inmate_name', 'allergies', 'medical_conditions', 'next_checkup_date', 'status'],
      rows,
      summary: {
        totalAlerts: rows.length
      }
    };
  },

  async MEDICAL_CHECKUPS({ prisonId, inmateId, medicalRecordId, bloodGroup, medicalCondition, startDate, endDate }) {
    const where = ['m.prison_id = ?'];
    const params = [prisonId];
    if (inmateId) { where.push('m.inmate_id = ?'); params.push(inmateId); }
    if (medicalRecordId) { where.push('m.medical_record_id = ?'); params.push(medicalRecordId); }
    if (bloodGroup) { where.push('m.blood_group = ?'); params.push(bloodGroup); }
    if (medicalCondition) {
      const cond = `%${medicalCondition}%`;
      where.push('(m.medical_conditions LIKE ? OR m.diagnosis LIKE ? OR m.allergies LIKE ?)');
      params.push(cond, cond, cond);
    }
    if (startDate) { where.push('m.record_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('m.record_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(m.checkup_details, '—') AS checkup_details,
              COALESCE(m.diagnosis, '—') AS diagnosis,
              DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
              DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
              COALESCE(s.full_name, '—') AS officer_name,
              m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
       WHERE ${where.join(' AND ')}
       ORDER BY COALESCE(m.next_checkup_date, m.last_checkup_date, m.record_date) DESC`,
      params
    );
    return {
      title: 'Medical Checkup Report',
      columns: ['Record ID', 'Ref', 'Inmate No', 'Inmate Name', 'Checkup Details', 'Diagnosis', 'Last Checkup', 'Next Review', 'Medical Officer', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'checkup_details', 'diagnosis', 'last_checkup_date', 'next_checkup_date', 'officer_name', 'status'],
      rows,
      summary: {
        totalCheckupRecords: rows.length,
        withUpcomingReview: rows.filter(r => Boolean(r.next_checkup_date)).length
      }
    };
  },

  async MEDICAL_HISTORY_REPORT(opts) {
    const { where, params } = buildMedicalWhere(opts, ["(m.medical_history IS NOT NULL AND TRIM(m.medical_history) <> '')"]);
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(m.blood_group, '—') AS blood_group,
              COALESCE(m.allergies, '—') AS allergies,
              COALESCE(m.medical_conditions, '—') AS medical_conditions,
              m.medical_history,
              DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
              COALESCE(s.full_name, '—') AS officer_name, m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.record_date DESC, m.updated_at DESC`,
      params
    );
    return {
      title: 'Medical History Report',
      columns: ['Record ID', 'Ref', 'Inmate No', 'Inmate Name', 'Blood Group', 'Allergies', 'Conditions', 'Medical History', 'Date', 'Officer', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'blood_group', 'allergies', 'medical_conditions', 'medical_history', 'record_date', 'officer_name', 'status'],
      rows,
      summary: { totalHistoryRecords: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  async MEDICAL_CONDITION_REPORT(opts) {
    const { where, params } = buildMedicalWhere(opts, ["((m.medical_conditions IS NOT NULL AND TRIM(m.medical_conditions) <> '') OR (m.allergies IS NOT NULL AND TRIM(m.allergies) <> ''))"]);
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(m.blood_group, '—') AS blood_group,
              COALESCE(m.allergies, '—') AS allergies,
              COALESCE(m.medical_conditions, '—') AS medical_conditions,
              COALESCE(m.diagnosis, '—') AS diagnosis,
              DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date, m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.record_date DESC, m.updated_at DESC`,
      params
    );
    return {
      title: 'Medical Condition & Allergies Report',
      columns: ['Record ID', 'Ref', 'Inmate No', 'Inmate Name', 'Blood Group', 'Allergies', 'Medical Conditions', 'Diagnosis', 'Record Date', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'blood_group', 'allergies', 'medical_conditions', 'diagnosis', 'record_date', 'status'],
      rows,
      summary: {
        totalConditionRecords: rows.length,
        withAllergies: rows.filter(r => r.allergies !== '—').length,
        monitored: rows.filter(r => r.status === 'MONITORED').length
      }
    };
  },

  async DIAGNOSIS_REPORT(opts) {
    const { where, params } = buildMedicalWhere(opts, ["(m.diagnosis IS NOT NULL AND TRIM(m.diagnosis) <> '')"]);
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              m.diagnosis,
              COALESCE(m.medical_conditions, '—') AS medical_conditions,
              COALESCE(m.treatment_details, '—') AS treatment_details,
              DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
              COALESCE(s.full_name, '—') AS officer_name, m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.record_date DESC, m.updated_at DESC`,
      params
    );
    return {
      title: 'Clinical Diagnosis Report',
      columns: ['Record ID', 'Ref', 'Inmate No', 'Inmate Name', 'Diagnosis', 'Conditions', 'Treatment', 'Record Date', 'Officer', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'diagnosis', 'medical_conditions', 'treatment_details', 'record_date', 'officer_name', 'status'],
      rows,
      summary: { totalDiagnoses: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  async MEDICATION_REPORT(opts) {
    const { where, params } = buildMedicalWhere(opts, ["(m.current_medications IS NOT NULL AND TRIM(m.current_medications) <> '')"]);
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              m.current_medications,
              COALESCE(m.allergies, '—') AS allergies,
              COALESCE(m.diagnosis, '—') AS diagnosis,
              DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
              DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date, m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.record_date DESC, m.updated_at DESC`,
      params
    );
    return {
      title: 'Inmate Medication Report',
      columns: ['Record ID', 'Ref', 'Inmate No', 'Inmate Name', 'Current Medications', 'Allergies', 'Diagnosis', 'Next Review', 'Record Date', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'current_medications', 'allergies', 'diagnosis', 'next_checkup_date', 'record_date', 'status'],
      rows,
      summary: { totalMedicationRecords: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  async UPCOMING_CHECKUPS(opts) {
    const { where, params } = buildMedicalWhere(opts, [
      'm.next_checkup_date IS NOT NULL',
      'm.next_checkup_date >= CURDATE()',
      "m.status IN ('ACTIVE', 'MONITORED')"
    ]);
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(m.diagnosis, '—') AS diagnosis,
              COALESCE(m.medical_conditions, '—') AS medical_conditions,
              DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
              DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
              COALESCE(s.full_name, '—') AS officer_name, m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.next_checkup_date ASC`,
      params
    );
    return {
      title: 'Upcoming Medical Checkups Report',
      columns: ['Record ID', 'Ref', 'Inmate No', 'Inmate Name', 'Diagnosis', 'Conditions', 'Last Checkup', 'Next Checkup', 'Officer', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'diagnosis', 'medical_conditions', 'last_checkup_date', 'next_checkup_date', 'officer_name', 'status'],
      rows,
      summary: { totalUpcomingCheckups: rows.length }
    };
  },

  async OVERDUE_CHECKUPS(opts) {
    const { where, params } = buildMedicalWhere(opts, [
      'm.next_checkup_date IS NOT NULL',
      'm.next_checkup_date < CURDATE()',
      "m.status IN ('ACTIVE', 'MONITORED')"
    ]);
    const [rows] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(m.diagnosis, '—') AS diagnosis,
              COALESCE(m.medical_conditions, '—') AS medical_conditions,
              DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
              DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
              DATEDIFF(CURDATE(), m.next_checkup_date) AS days_overdue,
              COALESCE(s.full_name, '—') AS officer_name, m.status
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.next_checkup_date ASC`,
      params
    );
    return {
      title: 'Overdue Medical Checkups Report',
      columns: ['Record ID', 'Ref', 'Inmate No', 'Inmate Name', 'Diagnosis', 'Last Checkup', 'Scheduled Checkup', 'Days Overdue', 'Officer', 'Status'],
      keys: ['medical_record_id', 'record_reference', 'inmate_number', 'inmate_name', 'diagnosis', 'last_checkup_date', 'next_checkup_date', 'days_overdue', 'officer_name', 'status'],
      rows,
      summary: { totalOverdueCheckups: rows.length }
    };
  },

  async MEDICAL_APPOINTMENTS() {
    return {
      title: 'Medical Appointments Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async MEDICAL_ASSESSMENTS() {
    return {
      title: 'Medical Assessments Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async TREATMENT_LOG() {
    return {
      title: 'Treatment Log Report (Removed)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'The Medical Treatment entity has been removed from the system.' }
    };
  },

  async MEDICATION_PRESCRIPTIONS() {
    return {
      title: 'Medication Prescriptions Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async MEDICAL_EMERGENCIES() {
    return {
      title: 'Medical Emergencies Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async HOSPITAL_REFERRALS() {
    return {
      title: 'Hospital Referrals Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  // ─── REHABILITATION OFFICER ───
  async PROGRAMME_LIST({ prisonId, programId, programType, startDate, endDate }) {
    const where = ['rp.prison_id = ?'];
    const params = [prisonId];
    if (programId) { where.push('rp.program_id = ?'); params.push(programId); }
    if (programType) { where.push('rp.program_type = ?'); params.push(programType); }
    if (startDate) { where.push('rp.start_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('rp.start_date <= ?'); params.push(endDate); }

    const [rows] = await pool.query(
      `SELECT rp.program_id, rp.program_code, rp.program_name, rp.program_type,
              COALESCE(rp.objectives, '—') AS objectives,
              COALESCE(rp.duration, '—') AS duration,
              DATE_FORMAT(rp.start_date, '%Y-%m-%d') AS start_date,
              DATE_FORMAT(rp.end_date, '%Y-%m-%d') AS end_date,
              rp.status, rp.capacity,
              COALESCE(s.full_name, '—') AS officer_name,
              COUNT(pe.enrollment_id) AS enrolled,
              SUM(CASE WHEN pe.completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count,
              SUM(CASE WHEN pe.completion_status <> 'COMPLETED' THEN 1 ELSE 0 END) AS incomplete_count
       FROM rehabilitationprogram rp
       LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
       LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
       WHERE ${where.join(' AND ')}
       GROUP BY rp.program_id, rp.program_code, rp.program_name, rp.program_type, rp.objectives, rp.duration, rp.start_date, rp.end_date, rp.status, rp.capacity, s.full_name
       ORDER BY rp.start_date DESC`,
      params
    );

    let sections = null;
    if (programId && rows.length === 1) {
      const p = rows[0];
      const [enrolledInmates] = await pool.query(
        `SELECT pe.enrollment_id, i.inmate_number,
                COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
                DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
                COALESCE(pe.attendance, '—') AS attendance,
                COALESCE(pe.overall_progress, '—') AS overall_progress,
                COALESCE(pe.performance, '—') AS performance,
                pe.completion_status
         FROM programenrollment pe
         JOIN inmate i ON pe.inmate_id = i.inmate_id
         WHERE pe.program_id = ? AND pe.prison_id = ?
         ORDER BY pe.enrollment_date DESC`,
        [programId, prisonId]
      );
      sections = [
        {
          key: 'programDetails',
          title: `Programme Details — ${p.program_name} (${p.program_code})`,
          entries: [
            ['Programme Code', p.program_code],
            ['Programme Name', p.program_name],
            ['Programme Type', p.program_type],
            ['Status', p.status],
            ['Duration', p.duration],
            ['Start Date', p.start_date || '—'],
            ['End Date', p.end_date || '—'],
            ['Capacity', `${p.enrolled} / ${p.capacity ?? '—'}`],
            ['Completed Enrolments', String(p.completed_count || 0)],
            ['Incomplete Enrolments', String(p.incomplete_count || 0)],
            ['Assigned Officer', p.officer_name],
            ['Objectives', p.objectives]
          ]
        },
        {
          key: 'enrolledInmates',
          title: 'Enrolled Inmates List',
          columns: ['Enrolment ID', 'Inmate No', 'Inmate Name', 'Enrolled Date', 'Attendance', 'Progress', 'Performance', 'Status'],
          keys: ['enrollment_id', 'inmate_number', 'inmate_name', 'enrollment_date', 'attendance', 'overall_progress', 'performance', 'completion_status'],
          rows: enrolledInmates,
          emptyMessage: 'No records available.'
        }
      ];
    }

    return {
      title: programId && rows.length === 1 ? `Rehabilitation Program Report — ${rows[0].program_name}` : 'Rehabilitation Program Report',
      columns: ['ID', 'Code', 'Programme Name', 'Type', 'Duration', 'Start', 'End', 'Capacity', 'Enrolled', 'Completed', 'Status'],
      keys: ['program_id', 'program_code', 'program_name', 'program_type', 'duration', 'start_date', 'end_date', 'capacity', 'enrolled', 'completed_count', 'status'],
      rows,
      sections,
      summary: {
        totalProgrammes: rows.length,
        active: rows.filter(r => r.status === 'ACTIVE').length,
        totalEnrolled: rows.reduce((s, r) => s + Number(r.enrolled || 0), 0),
        totalCompleted: rows.reduce((s, r) => s + Number(r.completed_count || 0), 0)
      }
    };
  },

  async PROGRAMME_ENROLLMENT(opts) {
    const { where, params } = buildRehabWhere(opts);
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, pe.enrollment_code,
              DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
              DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
              rp.program_name, rp.program_type, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(pe.attendance, '—') AS attendance,
              COALESCE(pe.overall_progress, '—') AS overall_progress,
              COALESCE(pe.performance, '—') AS performance,
              pe.completion_status
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.enrollment_date DESC`,
      params
    );
    return {
      title: 'Program Enrollment Report',
      columns: ['Enrolment ID', 'Enrolment Date', 'Completion Date', 'Programme', 'Type', 'Inmate No', 'Inmate Name', 'Attendance', 'Progress', 'Performance', 'Status'],
      keys: ['enrollment_id', 'enrollment_date', 'completion_date', 'program_name', 'program_type', 'inmate_number', 'inmate_name', 'attendance', 'overall_progress', 'performance', 'completion_status'],
      rows,
      summary: {
        total: rows.length,
        inProgress: rows.filter(r => ['IN_PROGRESS', 'ENROLLED'].includes(r.completion_status)).length,
        completed: rows.filter(r => r.completion_status === 'COMPLETED').length
      }
    };
  },

  async REHAB_ATTENDANCE_REPORT(opts) {
    const { where, params } = buildRehabWhere(opts);
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, rp.program_name, rp.program_type,
              i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
              COALESCE(NULLIF(TRIM(pe.attendance), ''), 'Not Recorded') AS attendance,
              pe.completion_status,
              COALESCE(pe.officer_remarks, '—') AS officer_remarks
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.enrollment_date DESC`,
      params
    );
    return {
      title: 'Inmate Attendance Report',
      columns: ['Enrolment ID', 'Programme', 'Type', 'Inmate No', 'Inmate Name', 'Enrolled Date', 'Attendance', 'Status', 'Remarks'],
      keys: ['enrollment_id', 'program_name', 'program_type', 'inmate_number', 'inmate_name', 'enrollment_date', 'attendance', 'completion_status', 'officer_remarks'],
      rows,
      summary: {
        totalRecords: rows.length,
        attendanceRecorded: rows.filter(r => r.attendance !== 'Not Recorded').length
      }
    };
  },

  async REHABILITATION_PROGRESS(opts) {
    const { where, params } = buildRehabWhere(opts);
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, pe.enrollment_code, rp.program_name, rp.program_type,
              i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
              DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
              COALESCE(pe.attendance, '—') AS attendance,
              COALESCE(pe.overall_progress, '—') AS overall_progress,
              COALESCE(pe.performance, '—') AS performance,
              COALESCE(pe.skills_acquired, '—') AS skills_acquired,
              COALESCE(pe.rehabilitation_progress, '—') AS rehabilitation_progress,
              COALESCE(pe.officer_remarks, '—') AS officer_remarks,
              pe.completion_status
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.updated_at DESC, pe.enrollment_date DESC`,
      params
    );
    return {
      title: 'Rehabilitation Progress Report',
      columns: ['Enrolment ID', 'Inmate No', 'Inmate Name', 'Programme', 'Enrolled', 'Attendance', 'Progress', 'Performance', 'Skills Acquired', 'Status'],
      keys: ['enrollment_id', 'inmate_number', 'inmate_name', 'program_name', 'enrollment_date', 'attendance', 'overall_progress', 'performance', 'skills_acquired', 'completion_status'],
      rows,
      summary: {
        totalEnrolments: rows.length,
        completed: rows.filter(r => r.completion_status === 'COMPLETED').length,
        inProgress: rows.filter(r => ['IN_PROGRESS', 'ENROLLED'].includes(r.completion_status)).length
      }
    };
  },

  async PROGRAM_PERFORMANCE_REPORT(opts) {
    const { where, params } = buildRehabWhere(opts, ["(pe.performance IS NOT NULL AND TRIM(pe.performance) <> '')"]);
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, rp.program_name, rp.program_type,
              i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              COALESCE(pe.attendance, '—') AS attendance,
              COALESCE(pe.overall_progress, '—') AS overall_progress,
              pe.performance,
              COALESCE(pe.skills_acquired, '—') AS skills_acquired,
              pe.completion_status
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY rp.program_name ASC, pe.updated_at DESC`,
      params
    );
    return {
      title: 'Program Performance Report',
      columns: ['Enrolment ID', 'Programme', 'Type', 'Inmate No', 'Inmate Name', 'Attendance', 'Overall Progress', 'Performance', 'Skills Acquired', 'Status'],
      keys: ['enrollment_id', 'program_name', 'program_type', 'inmate_number', 'inmate_name', 'attendance', 'overall_progress', 'performance', 'skills_acquired', 'completion_status'],
      rows,
      summary: {
        totalPerformanceRecords: rows.length,
        completed: rows.filter(r => r.completion_status === 'COMPLETED').length
      }
    };
  },

  async PROGRAMME_COMPLETIONS(opts) {
    const { where, params } = buildRehabWhere(opts, ["pe.completion_status = 'COMPLETED'"]);
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, rp.program_name, rp.program_type, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
              DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
              COALESCE(pe.performance, '—') AS performance,
              COALESCE(pe.skills_acquired, '—') AS skills_acquired
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.completion_date DESC`,
      params
    );
    return {
      title: 'Program Completion Report',
      columns: ['Enrolment ID', 'Programme', 'Type', 'Inmate No', 'Inmate Name', 'Enrolled', 'Completed', 'Performance', 'Skills Acquired'],
      keys: ['enrollment_id', 'program_name', 'program_type', 'inmate_number', 'inmate_name', 'enrollment_date', 'completion_date', 'performance', 'skills_acquired'],
      rows,
      summary: { totalCompleted: rows.length }
    };
  },

  async SKILLS_ACQUIRED_REPORT(opts) {
    const { where, params } = buildRehabWhere(opts, ["(pe.skills_acquired IS NOT NULL AND TRIM(pe.skills_acquired) <> '')"]);
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, rp.program_name, rp.program_type,
              i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              pe.skills_acquired,
              COALESCE(pe.performance, '—') AS performance,
              DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
              pe.completion_status
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.updated_at DESC`,
      params
    );
    return {
      title: 'Skills Acquired Report',
      columns: ['Enrolment ID', 'Programme', 'Type', 'Inmate No', 'Inmate Name', 'Skills Acquired', 'Performance', 'Completed', 'Status'],
      keys: ['enrollment_id', 'program_name', 'program_type', 'inmate_number', 'inmate_name', 'skills_acquired', 'performance', 'completion_date', 'completion_status'],
      rows,
      summary: { totalSkillRecords: rows.length, completed: rows.filter(r => r.completion_status === 'COMPLETED').length }
    };
  },

  async INCOMPLETE_PROGRAMS_REPORT(opts) {
    const { where, params } = buildRehabWhere(opts, ["pe.completion_status <> 'COMPLETED'"]);
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, rp.program_name, rp.program_type,
              i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
              COALESCE(pe.attendance, '—') AS attendance,
              COALESCE(pe.overall_progress, '—') AS overall_progress,
              pe.completion_status,
              COALESCE(pe.officer_remarks, '—') AS officer_remarks
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.enrollment_date DESC`,
      params
    );
    return {
      title: 'Incomplete Program Report',
      columns: ['Enrolment ID', 'Programme', 'Type', 'Inmate No', 'Inmate Name', 'Enrolled Date', 'Attendance', 'Progress', 'Status', 'Remarks'],
      keys: ['enrollment_id', 'program_name', 'program_type', 'inmate_number', 'inmate_name', 'enrollment_date', 'attendance', 'overall_progress', 'completion_status', 'officer_remarks'],
      rows,
      summary: {
        totalIncomplete: rows.length,
        inProgress: rows.filter(r => ['IN_PROGRESS', 'ENROLLED'].includes(r.completion_status)).length,
        withdrawn: rows.filter(r => r.completion_status === 'WITHDRAWN').length
      }
    };
  },

  async REHAB_DEPARTMENT_SUMMARY(opts) {
    const { prisonId, programId, programType } = opts;
    const progWhere = ['rp.prison_id = ?'];
    const progParams = [prisonId];
    if (programId) { progWhere.push('rp.program_id = ?'); progParams.push(programId); }
    if (programType) { progWhere.push('rp.program_type = ?'); progParams.push(programType); }

    const [programs] = await pool.query(
      `SELECT rp.program_id, rp.program_code, rp.program_name, rp.program_type,
              rp.capacity, rp.status,
              COALESCE(s.full_name, '—') AS officer_name,
              COUNT(pe.enrollment_id) AS total_enrolled,
              SUM(CASE WHEN pe.completion_status IN ('ENROLLED', 'IN_PROGRESS') THEN 1 ELSE 0 END) AS active_count,
              SUM(CASE WHEN pe.completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count,
              SUM(CASE WHEN pe.completion_status <> 'COMPLETED' THEN 1 ELSE 0 END) AS incomplete_count
       FROM rehabilitationprogram rp
       LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
       LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
       WHERE ${progWhere.join(' AND ')}
       GROUP BY rp.program_id, rp.program_code, rp.program_name, rp.program_type, rp.capacity, rp.status, s.full_name
       ORDER BY rp.program_name ASC`,
      progParams
    );

    const { where: enrWhere, params: enrParams } = buildRehabWhere(opts);
    const [[totals]] = await pool.query(
      `SELECT COUNT(DISTINCT pe.inmate_id) AS unique_inmates,
              COUNT(pe.enrollment_id) AS total_enrollments,
              SUM(CASE WHEN pe.completion_status IN ('ENROLLED', 'IN_PROGRESS') THEN 1 ELSE 0 END) AS active_enrollments,
              SUM(CASE WHEN pe.completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_enrollments,
              SUM(CASE WHEN pe.completion_status <> 'COMPLETED' THEN 1 ELSE 0 END) AS incomplete_enrollments,
              SUM(CASE WHEN pe.attendance IS NOT NULL AND TRIM(pe.attendance) <> '' THEN 1 ELSE 0 END) AS with_attendance,
              SUM(CASE WHEN pe.overall_progress IS NOT NULL AND TRIM(pe.overall_progress) <> '' THEN 1 ELSE 0 END) AS with_progress
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       WHERE ${enrWhere.join(' AND ')}`,
      enrParams
    );

    const totalCapacity = programs.reduce((s, r) => s + Number(r.capacity || 0), 0);
    const totalEnrolledSum = programs.reduce((s, r) => s + Number(r.total_enrolled || 0), 0);
    const utilization = totalCapacity > 0 ? `${Math.round((totalEnrolledSum / totalCapacity) * 100)}%` : 'N/A';

    return {
      title: 'Rehabilitation Department Summary Report',
      columns: ['Code', 'Programme Name', 'Type', 'Capacity', 'Enrolled', 'Active', 'Completed', 'Incomplete', 'Officer', 'Status'],
      keys: ['program_code', 'program_name', 'program_type', 'capacity', 'total_enrolled', 'active_count', 'completed_count', 'incomplete_count', 'officer_name', 'status'],
      rows: programs,
      summary: {
        totalPrograms: programs.length,
        activePrograms: programs.filter(r => r.status === 'ACTIVE').length,
        totalEnrolledInmates: Number(totals?.unique_inmates || 0),
        activeEnrollments: Number(totals?.active_enrollments || 0),
        completedEnrollments: Number(totals?.completed_enrollments || 0),
        incompleteEnrollments: Number(totals?.incomplete_enrollments || 0),
        capacityUtilization: utilization,
        recordsWithAttendance: Number(totals?.with_attendance || 0),
        recordsWithProgress: Number(totals?.with_progress || 0)
      }
    };
  },

  async ACTIVE_ENROLMENTS({ prisonId, startDate, endDate }) {
    const where = ['pe.prison_id = ?', "pe.completion_status IN ('IN_PROGRESS', 'ENROLLED')", "rp.status = 'ACTIVE'"];
    const params = [prisonId];
    if (startDate) { where.push('pe.enrollment_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('pe.enrollment_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, rp.program_name, rp.program_type, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
              pe.completion_status, COALESCE(pe.overall_progress, '—') AS overall_progress
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.enrollment_date DESC`, params
    );
    return {
      title: 'Active Enrolments Report',
      columns: ['Enrolment ID', 'Programme', 'Category', 'Inmate No', 'Inmate Name', 'Enrolled Date', 'Status', 'Progress'],
      keys: ['enrollment_id', 'program_name', 'program_type', 'inmate_number', 'inmate_name', 'enrollment_date', 'completion_status', 'overall_progress'],
      rows,
      summary: { activeEnrolments: rows.length }
    };
  },

  async COUNSELLING_SUMMARY() {
    return {
      title: 'Counselling Summary Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async BEHAVIOURAL_ASSESSMENTS() {
    return {
      title: 'Behavioural Assessments Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async ATTENDANCE_REPORT() {
    return {
      title: 'Attendance Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async REINTEGRATION_PLANS() {
    return {
      title: 'Reintegration Plans Report (Deprecated)',
      columns: [],
      keys: [],
      rows: [],
      summary: { message: 'Entity has been removed from the system.' }
    };
  },

  async CELL_ASSIGNMENTS({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('c.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('ca.assigned_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('ca.assigned_date <= ?'); params.push(endDate); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT ca.assignment_id, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              p.prison_name, c.block, c.cell_number,
              DATE_FORMAT(ca.assigned_date, '%Y-%m-%d') AS assigned_date,
              ca.status, COALESCE(s.full_name, '—') AS assigned_by_name
       FROM cell_assignment ca
       JOIN inmate i ON ca.inmate_id = i.inmate_id
       JOIN cell c ON ca.cell_id = c.cell_id
       LEFT JOIN prison p ON c.prison_id = p.prison_id
       LEFT JOIN staff s ON ca.assigned_by = s.staff_id
       ${whereSql}
       ORDER BY ca.assigned_date DESC, ca.created_at DESC`,
      params
    );
    return {
      title: 'Cell Assignments Report',
      columns: ['Assignment ID', 'Inmate No', 'Inmate Name', 'Prison', 'Block', 'Cell No', 'Assigned Date', 'Status', 'Assigned By'],
      keys: ['assignment_id', 'inmate_number', 'inmate_name', 'prison_name', 'block', 'cell_number', 'assigned_date', 'status', 'assigned_by_name'],
      rows,
      summary: { totalAssignments: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  async RELEASE_RECORDS({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('r.prison_id = ?'); params.push(prisonId); }
    if (startDate) { where.push('r.release_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('r.release_date <= ?'); params.push(endDate); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT r.release_id, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              p.prison_name,
              DATE_FORMAT(r.release_date, '%Y-%m-%d') AS release_date,
              r.release_type, COALESCE(r.release_authority, '—') AS release_authority,
              r.release_status
       FROM releases r
       JOIN inmate i ON r.inmate_id = i.inmate_id
       LEFT JOIN prison p ON r.prison_id = p.prison_id
       ${whereSql}
       ORDER BY r.release_date DESC`,
      params
    );
    return {
      title: 'Inmate Release Records Report',
      columns: ['Release ID', 'Inmate No', 'Inmate Name', 'Prison', 'Release Date', 'Type', 'Authority', 'Status'],
      keys: ['release_id', 'inmate_number', 'inmate_name', 'prison_name', 'release_date', 'release_type', 'release_authority', 'release_status'],
      rows,
      summary: { totalReleases: rows.length }
    };
  },

  async REHABILITATION_SUMMARY({ prisonId, startDate, endDate }) {
    const progWhere = [];
    const progParams = [];
    if (prisonId) { progWhere.push('rp.prison_id = ?'); progParams.push(prisonId); }
    const progWhereSql = progWhere.length ? `WHERE ${progWhere.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT rp.program_id, rp.program_code, rp.program_name, rp.program_type,
              p.prison_name, COALESCE(s.full_name, '—') AS officer_name,
              rp.capacity, rp.status,
              COUNT(pe.enrollment_id) AS total_enrolled,
              SUM(CASE WHEN pe.completion_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count
       FROM rehabilitationprogram rp
       LEFT JOIN prison p ON rp.prison_id = p.prison_id
       LEFT JOIN staff s ON rp.assigned_officer_id = s.staff_id
       LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
         ${startDate ? 'AND pe.enrollment_date >= ?' : ''}
         ${endDate ? 'AND pe.enrollment_date <= ?' : ''}
       ${progWhereSql}
       GROUP BY rp.program_id, rp.program_code, rp.program_name, rp.program_type, p.prison_name, s.full_name, rp.capacity, rp.status
       ORDER BY rp.program_name ASC`,
      [...(startDate ? [startDate] : []), ...(endDate ? [endDate] : []), ...progParams]
    );
    return {
      title: 'Rehabilitation Programmes Summary Report',
      columns: ['Program ID', 'Code', 'Programme Name', 'Type', 'Prison', 'Officer', 'Capacity', 'Enrolled', 'Completed', 'Status'],
      keys: ['program_id', 'program_code', 'program_name', 'program_type', 'prison_name', 'officer_name', 'capacity', 'total_enrolled', 'completed_count', 'status'],
      rows,
      summary: { totalProgrammes: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  async INDIVIDUAL_INMATE_REPORT({ prisonId, inmateId, role }) {
    if (!inmateId) {
      throw Object.assign(new Error('Please select an inmate to generate an Individual Inmate Report.'), { statusCode: 400 });
    }

    const [[inmate]] = await pool.query(
      `SELECT i.inmate_id, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS full_name,
              i.NIC, DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth,
              i.gender, i.nationality, i.address, i.photo,
              DATE_FORMAT(i.admission_date, '%Y-%m-%d') AS admission_date,
              i.prison_id, p.prison_name,
              c.cell_id, c.block AS current_block, c.cell_number AS current_cell,
              i.legal_status, i.inmate_status
       FROM inmate i
       LEFT JOIN prison p ON i.prison_id = p.prison_id
       LEFT JOIN cell c ON i.cell_id = c.cell_id
       WHERE i.inmate_id = ?`,
      [inmateId]
    );

    if (!inmate) {
      throw Object.assign(new Error(`Inmate "${inmateId}" was not found.`), { statusCode: 404 });
    }

    if (role !== 'SYSTEM_ADMIN' && prisonId && inmate.prison_id !== prisonId) {
      throw Object.assign(new Error('Access denied: selected inmate does not belong to your assigned prison.'), { statusCode: 403 });
    }

    const includeCustodyMetadata = ['SYSTEM_ADMIN', 'PRISON_OFFICER', 'LEGAL_OFFICER'].includes(role);
    const inmateProfile = {
      inmateId: inmate.inmate_id,
      inmateNumber: inmate.inmate_number,
      fullName: inmate.full_name,
      dateOfBirth: inmate.date_of_birth || '—',
      gender: inmate.gender || '—',
      prisonId: inmate.prison_id,
      prisonName: inmate.prison_name || '—',
      inmateStatus: inmate.inmate_status || '—',
      ...(includeCustodyMetadata
        ? {
            nic: inmate.NIC || '—',
            nationality: inmate.nationality || '—',
            address: inmate.address || '—',
            photo: inmate.photo || null,
            currentCell: inmate.current_cell ? `${inmate.current_block || 'Block'} - ${inmate.current_cell}` : 'Unassigned',
            admissionDate: inmate.admission_date || '—',
            legalStatus: inmate.legal_status || '—'
          }
        : role === 'MEDICAL_OFFICER' || role === 'REHABILITATION_OFFICER'
          ? {
              photo: inmate.photo || null,
              currentCell: inmate.current_cell ? `${inmate.current_block || 'Block'} - ${inmate.current_cell}` : 'Unassigned'
            }
          : {})
    };

    const sections = [];
    const summary = {
      inmateNumber: inmateProfile.inmateNumber,
      prison: inmateProfile.prisonName
    };
    let titlePrefix = 'Individual Inmate Report';

    // Query and build ONLY the sections permitted for the authenticated role (no cross-department leakage)
    if (role === 'MEDICAL_OFFICER') {
      titlePrefix = 'Individual Inmate Clinical Report';
      const [medicalRows] = await pool.query(
        `SELECT m.medical_record_id, m.record_reference,
                DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
                m.blood_group, m.allergies, m.medical_conditions, m.medical_history,
                m.diagnosis, m.current_medications, m.checkup_details, m.treatment_details,
                m.medical_notes,
                DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
                DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
                COALESCE(s.full_name, '—') AS officer_name,
                m.status
         FROM medicalrecord m
         LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
         WHERE m.inmate_id = ? AND m.prison_id = ?
         ORDER BY m.record_date DESC, m.updated_at DESC`,
        [inmateId, prisonId]
      );

      sections.push({
        key: 'medicalRecords',
        title: 'Medical & Clinical Records',
        columns: ['Record ID', 'Ref', 'Date', 'Blood', 'Diagnosis', 'Conditions', 'Medications', 'Treatment', 'Next Review', 'Officer', 'Status'],
        keys: ['medical_record_id', 'record_reference', 'record_date', 'blood_group', 'diagnosis', 'medical_conditions', 'current_medications', 'treatment_details', 'next_checkup_date', 'officer_name', 'status'],
        rows: medicalRows.map(r => ({
          ...r,
          blood_group: r.blood_group || '—',
          diagnosis: r.diagnosis || '—',
          medical_conditions: r.medical_conditions || '—',
          current_medications: r.current_medications || '—',
          treatment_details: r.treatment_details || '—',
          next_checkup_date: r.next_checkup_date || '—'
        })),
        emptyMessage: 'No records available.'
      });

      const hasVal = (v) => v !== null && v !== undefined && String(v).trim() !== '';
      for (const rec of medicalRows) {
        const entries = [
          ['Record Reference', `${rec.record_reference || rec.medical_record_id} (${rec.status})`],
          ['Record Date', rec.record_date || '—'],
          ['Assigned Medical Officer', rec.officer_name || '—']
        ];
        if (hasVal(rec.blood_group)) entries.push(['Blood Group', rec.blood_group]);
        if (hasVal(rec.allergies)) entries.push(['Allergies', rec.allergies]);
        if (hasVal(rec.medical_conditions)) entries.push(['Medical Conditions', rec.medical_conditions]);
        if (hasVal(rec.medical_history)) entries.push(['Medical History', rec.medical_history]);
        if (hasVal(rec.diagnosis)) entries.push(['Diagnosis', rec.diagnosis]);
        if (hasVal(rec.current_medications)) entries.push(['Current Medications', rec.current_medications]);
        if (hasVal(rec.checkup_details)) entries.push(['Checkup Details', rec.checkup_details]);
        if (hasVal(rec.treatment_details)) entries.push(['Treatment Details', rec.treatment_details]);
        if (hasVal(rec.medical_notes)) entries.push(['Medical Notes', rec.medical_notes]);
        if (hasVal(rec.last_checkup_date)) entries.push(['Last Checkup Date', rec.last_checkup_date]);
        if (hasVal(rec.next_checkup_date)) entries.push(['Next Checkup Date', rec.next_checkup_date]);
        sections.push({
          key: `clinicalDetail_${rec.medical_record_id}`,
          title: `Clinical Details — ${rec.record_reference || rec.medical_record_id}`,
          entries
        });
      }

      summary.totalMedicalRecords = medicalRows.length;
      summary.activeCases = medicalRows.filter(r => r.status === 'ACTIVE').length;
      summary.monitoredCases = medicalRows.filter(r => r.status === 'MONITORED').length;
    } else if (role === 'REHABILITATION_OFFICER') {
      titlePrefix = 'Individual Inmate Rehabilitation Report';
      const [rehabRows] = await pool.query(
        `SELECT pe.enrollment_id, pe.enrollment_code, rp.program_name, rp.program_type,
                DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
                DATE_FORMAT(pe.completion_date, '%Y-%m-%d') AS completion_date,
                pe.completion_status,
                COALESCE(pe.attendance, '—') AS attendance,
                COALESCE(pe.overall_progress, '—') AS overall_progress,
                COALESCE(pe.performance, '—') AS performance,
                COALESCE(pe.skills_acquired, '—') AS skills_acquired,
                COALESCE(pe.rehabilitation_progress, '—') AS rehabilitation_progress,
                COALESCE(pe.officer_remarks, '—') AS officer_remarks
         FROM programenrollment pe
         JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
         WHERE pe.inmate_id = ? AND pe.prison_id = ?
         ORDER BY pe.enrollment_date DESC`,
        [inmateId, prisonId]
      );

      sections.push({
        key: 'rehabilitationEnrolments',
        title: 'Rehabilitation Programme Enrolments & Completion Status',
        columns: ['Enrolment ID', 'Code', 'Programme', 'Type', 'Enrolled Date', 'Completed Date', 'Status'],
        keys: ['enrollment_id', 'enrollment_code', 'program_name', 'program_type', 'enrollment_date', 'completion_date', 'completion_status'],
        rows: rehabRows.map(r => ({ ...r, completion_date: r.completion_date || '—' })),
        emptyMessage: 'No records available.'
      });

      sections.push({
        key: 'rehabilitationProgress',
        title: 'Attendance, Progress, Performance, Skills & Remarks',
        columns: ['Enrolment ID', 'Programme', 'Attendance', 'Overall Progress', 'Performance', 'Skills Acquired', 'Progress Notes', 'Officer Remarks'],
        keys: ['enrollment_id', 'program_name', 'attendance', 'overall_progress', 'performance', 'skills_acquired', 'rehabilitation_progress', 'officer_remarks'],
        rows: rehabRows,
        emptyMessage: 'No records available.'
      });

      summary.totalEnrolments = rehabRows.length;
      summary.activeEnrolments = rehabRows.filter(r => ['IN_PROGRESS', 'ENROLLED'].includes(r.completion_status)).length;
      summary.completedProgrammes = rehabRows.filter(r => r.completion_status === 'COMPLETED').length;
    } else if (role === 'LEGAL_OFFICER') {
      titlePrefix = 'Individual Inmate Legal Report';
      const [courtCases] = await pool.query(
        `SELECT case_id, case_number, court_name, case_type, case_status, legal_status,
                COALESCE(bail_status, '—') AS bail_status, priority,
                DATE_FORMAT(filing_date, '%Y-%m-%d') AS filing_date,
                DATE_FORMAT(next_hearing_date, '%Y-%m-%d') AS next_hearing_date
         FROM courtcase
         WHERE inmate_id = ? AND prison_id = ?
         ORDER BY filing_date DESC`,
        [inmateId, prisonId]
      );
      const [courtHearings] = await pool.query(
        `SELECT h.hearing_id, h.hearing_code, c.case_number,
                DATE_FORMAT(h.hearing_date, '%Y-%m-%d') AS hearing_date,
                h.hearing_time, h.court_name, h.hearing_type, h.hearing_status,
                COALESCE(h.outcome, '—') AS outcome
         FROM courthearing h
         JOIN courtcase c ON h.case_id = c.case_id
         WHERE c.inmate_id = ? AND c.prison_id = ?
         ORDER BY h.hearing_date DESC, h.hearing_time DESC`,
        [inmateId, prisonId]
      );
      const [legalDocs] = await pool.query(
        `SELECT document_id, document_reference, document_type, title, verification_status,
                DATE_FORMAT(created_at, '%Y-%m-%d') AS uploaded_date
         FROM legal_document
         WHERE inmate_id = ? AND prison_id = ?
         ORDER BY created_at DESC`,
        [inmateId, prisonId]
      );
      const [custodyAdmissions] = await pool.query(
        `SELECT a.admission_id, a.admission_number,
                DATE_FORMAT(a.admission_date, '%Y-%m-%d') AS admission_date,
                a.admission_type, a.legal_status,
                COALESCE(a.committing_authority, '—') AS committing_authority,
                COALESCE(a.court_name, '—') AS court_name,
                COALESCE(a.case_number, '—') AS case_number,
                COALESCE(a.court_order_reference, '—') AS court_order_reference
         FROM admission a
         WHERE a.inmate_id = ? AND a.prison_id = ?
         ORDER BY a.admission_date DESC`,
        [inmateId, prisonId]
      );

      sections.push(
        {
          key: 'courtCases',
          title: 'Court Cases',
          columns: ['Case ID', 'Case No', 'Court', 'Type', 'Legal Status', 'Bail Status', 'Priority', 'Filing Date', 'Status'],
          keys: ['case_id', 'case_number', 'court_name', 'case_type', 'legal_status', 'bail_status', 'priority', 'filing_date', 'case_status'],
          rows: courtCases,
          emptyMessage: 'No records available.'
        },
        {
          key: 'courtHearings',
          title: 'Court Hearings',
          columns: ['Hearing ID', 'Case No', 'Date', 'Time', 'Court', 'Type', 'Status', 'Outcome'],
          keys: ['hearing_id', 'case_number', 'hearing_date', 'hearing_time', 'court_name', 'hearing_type', 'hearing_status', 'outcome'],
          rows: courtHearings,
          emptyMessage: 'No records available.'
        },
        {
          key: 'legalDocuments',
          title: 'Legal Documents & Verification Status',
          columns: ['Doc ID', 'Reference', 'Type', 'Title', 'Verification Status', 'Date'],
          keys: ['document_id', 'document_reference', 'document_type', 'title', 'verification_status', 'uploaded_date'],
          rows: legalDocs,
          emptyMessage: 'No records available.'
        },
        {
          key: 'legalCustodyAdmissions',
          title: 'Committal Authority & Legal Custody Summary',
          columns: ['Admission ID', 'Number', 'Date', 'Custody Type', 'Legal Status', 'Committing Authority', 'Court', 'Case No', 'Order Ref'],
          keys: ['admission_id', 'admission_number', 'admission_date', 'admission_type', 'legal_status', 'committing_authority', 'court_name', 'case_number', 'court_order_reference'],
          rows: custodyAdmissions,
          emptyMessage: 'No records available.'
        }
      );

      summary.courtCases = courtCases.length;
      summary.courtHearings = courtHearings.length;
      summary.legalDocuments = legalDocs.length;
    } else if (role === 'PRISON_OFFICER') {
      titlePrefix = 'Individual Inmate Operational Report';
      const [admissions] = await pool.query(
        `SELECT a.admission_id, a.admission_number,
                DATE_FORMAT(a.admission_date, '%Y-%m-%d') AS admission_date,
                a.admission_type, a.legal_status,
                COALESCE(a.committing_authority, '—') AS committing_authority,
                COALESCE(a.court_name, '—') AS court_name,
                p.prison_name
         FROM admission a
         LEFT JOIN prison p ON a.prison_id = p.prison_id
         WHERE a.inmate_id = ? AND a.prison_id = ?
         ORDER BY a.admission_date DESC, a.admission_time DESC`,
        [inmateId, prisonId]
      );
      const [cellAssignments] = await pool.query(
        `SELECT ca.assignment_id, p.prison_name, c.block, c.cell_number, c.cell_type,
                DATE_FORMAT(ca.assigned_date, '%Y-%m-%d') AS assigned_date,
                ca.status, COALESCE(s.full_name, '—') AS assigned_by_name
         FROM cell_assignment ca
         JOIN cell c ON ca.cell_id = c.cell_id
         LEFT JOIN prison p ON c.prison_id = p.prison_id
         LEFT JOIN staff s ON ca.assigned_by = s.staff_id
         WHERE ca.inmate_id = ? AND c.prison_id = ?
         ORDER BY ca.assigned_date DESC, ca.created_at DESC`,
        [inmateId, prisonId]
      );
      const [transfers] = await pool.query(
        `SELECT pt.transfer_id, pt.transfer_reference,
                pf.prison_name AS from_prison, pto.prison_name AS to_prison,
                DATE_FORMAT(pt.request_date, '%Y-%m-%d') AS request_date,
                pt.transfer_status, pt.priority, pt.transfer_reason
         FROM prison_transfer pt
         LEFT JOIN prison pf ON pt.from_prison_id = pf.prison_id
         LEFT JOIN prison pto ON pt.to_prison_id = pto.prison_id
         WHERE pt.inmate_id = ? AND (pt.from_prison_id = ? OR pt.to_prison_id = ?)
         ORDER BY pt.request_date DESC, pt.created_at DESC`,
        [inmateId, prisonId, prisonId]
      );
      const [releases] = await pool.query(
        `SELECT r.release_id, p.prison_name,
                DATE_FORMAT(r.release_date, '%Y-%m-%d') AS release_date,
                r.release_type, COALESCE(r.release_authority, '—') AS release_authority,
                r.release_status
         FROM releases r
         LEFT JOIN prison p ON r.prison_id = p.prison_id
         WHERE r.inmate_id = ? AND r.prison_id = ?
         ORDER BY r.release_date DESC`,
        [inmateId, prisonId]
      );
      const [visits] = await pool.query(
        `SELECT v.visit_id, DATE_FORMAT(v.visit_date, '%Y-%m-%d') AS visit_date,
                v.visit_time, v.visit_type, vis.full_name AS visitor_name,
                vis.relationship_to_inmate, v.visitor_pass_number, v.visit_status
         FROM visit v
         JOIN visitor vis ON v.visitor_id = vis.visitor_id
         WHERE v.inmate_id = ? AND v.prison_id = ?
         ORDER BY v.visit_date DESC, v.visit_time DESC`,
        [inmateId, prisonId]
      );
      const [incidents] = await pool.query(
        `SELECT inc.incident_id, inc.incident_code, inc.incident_type,
                DATE_FORMAT(inc.incident_date, '%Y-%m-%d') AS incident_date,
                inc.location, inc.severity, inc.incident_status
         FROM incident inc
         WHERE inc.inmate_id = ? AND inc.prison_id = ?
         ORDER BY inc.incident_date DESC, inc.incident_time DESC`,
        [inmateId, prisonId]
      );

      sections.push(
        {
          key: 'admissions',
          title: 'Admission History',
          columns: ['Admission ID', 'Number', 'Date', 'Type', 'Legal Status', 'Court', 'Prison'],
          keys: ['admission_id', 'admission_number', 'admission_date', 'admission_type', 'legal_status', 'court_name', 'prison_name'],
          rows: admissions,
          emptyMessage: 'No records available.'
        },
        {
          key: 'cellAssignments',
          title: 'Cell Assignment History',
          columns: ['Assignment ID', 'Prison', 'Block', 'Cell', 'Assigned Date', 'Status', 'Assigned By'],
          keys: ['assignment_id', 'prison_name', 'block', 'cell_number', 'assigned_date', 'status', 'assigned_by_name'],
          rows: cellAssignments,
          emptyMessage: 'No records available.'
        },
        {
          key: 'transfers',
          title: 'Prison Transfer History',
          columns: ['Transfer ID', 'Reference', 'From Prison', 'To Prison', 'Request Date', 'Status', 'Reason'],
          keys: ['transfer_id', 'transfer_reference', 'from_prison', 'to_prison', 'request_date', 'transfer_status', 'transfer_reason'],
          rows: transfers,
          emptyMessage: 'No records available.'
        },
        {
          key: 'releases',
          title: 'Release Records',
          columns: ['Release ID', 'Prison', 'Release Date', 'Type', 'Authority', 'Status'],
          keys: ['release_id', 'prison_name', 'release_date', 'release_type', 'release_authority', 'release_status'],
          rows: releases,
          emptyMessage: 'No records available.'
        },
        {
          key: 'visits',
          title: 'Visit History',
          columns: ['Visit ID', 'Date', 'Time', 'Type', 'Visitor', 'Relationship', 'Pass No', 'Status'],
          keys: ['visit_id', 'visit_date', 'visit_time', 'visit_type', 'visitor_name', 'relationship_to_inmate', 'visitor_pass_number', 'visit_status'],
          rows: visits,
          emptyMessage: 'No records available.'
        },
        {
          key: 'incidents',
          title: 'Incident Records',
          columns: ['Incident ID', 'Code', 'Date', 'Type', 'Location', 'Severity', 'Status'],
          keys: ['incident_id', 'incident_code', 'incident_date', 'incident_type', 'location', 'severity', 'incident_status'],
          rows: incidents,
          emptyMessage: 'No records available.'
        }
      );

      summary.admissions = admissions.length;
      summary.cellAssignments = cellAssignments.length;
      summary.transfers = transfers.length;
      summary.releases = releases.length;
      summary.visits = visits.length;
      summary.incidents = incidents.length;
    } else {
      // SYSTEM_ADMIN — comprehensive authorized institutional dossier
      titlePrefix = 'Individual Inmate Dossier';
      const [admissions] = await pool.query(
        `SELECT a.admission_id, a.admission_number,
                DATE_FORMAT(a.admission_date, '%Y-%m-%d') AS admission_date,
                a.admission_type, a.legal_status,
                COALESCE(a.committing_authority, '—') AS committing_authority,
                COALESCE(a.court_name, '—') AS court_name,
                COALESCE(a.case_number, '—') AS case_number,
                p.prison_name
         FROM admission a
         LEFT JOIN prison p ON a.prison_id = p.prison_id
         WHERE a.inmate_id = ?
         ORDER BY a.admission_date DESC, a.admission_time DESC`,
        [inmateId]
      );
      const [cellAssignments] = await pool.query(
        `SELECT ca.assignment_id, p.prison_name, c.block, c.cell_number, c.cell_type,
                DATE_FORMAT(ca.assigned_date, '%Y-%m-%d') AS assigned_date,
                ca.status, COALESCE(s.full_name, '—') AS assigned_by_name
         FROM cell_assignment ca
         JOIN cell c ON ca.cell_id = c.cell_id
         LEFT JOIN prison p ON c.prison_id = p.prison_id
         LEFT JOIN staff s ON ca.assigned_by = s.staff_id
         WHERE ca.inmate_id = ?
         ORDER BY ca.assigned_date DESC, ca.created_at DESC`,
        [inmateId]
      );
      const [transfers] = await pool.query(
        `SELECT pt.transfer_id, pt.transfer_reference,
                pf.prison_name AS from_prison, pto.prison_name AS to_prison,
                DATE_FORMAT(pt.request_date, '%Y-%m-%d') AS request_date,
                DATE_FORMAT(pt.scheduled_date, '%Y-%m-%d') AS scheduled_date,
                pt.transfer_status, pt.priority, pt.transfer_reason
         FROM prison_transfer pt
         LEFT JOIN prison pf ON pt.from_prison_id = pf.prison_id
         LEFT JOIN prison pto ON pt.to_prison_id = pto.prison_id
         WHERE pt.inmate_id = ?
         ORDER BY pt.request_date DESC, pt.created_at DESC`,
        [inmateId]
      );
      const [releases] = await pool.query(
        `SELECT r.release_id, p.prison_name,
                DATE_FORMAT(r.release_date, '%Y-%m-%d') AS release_date,
                r.release_type, COALESCE(r.release_authority, '—') AS release_authority,
                COALESCE(r.court_order_reference, '—') AS court_order_reference,
                r.release_status
         FROM releases r
         LEFT JOIN prison p ON r.prison_id = p.prison_id
         WHERE r.inmate_id = ?
         ORDER BY r.release_date DESC`,
        [inmateId]
      );
      const [visits] = await pool.query(
        `SELECT v.visit_id, DATE_FORMAT(v.visit_date, '%Y-%m-%d') AS visit_date,
                v.visit_time, v.visit_type, vis.full_name AS visitor_name,
                vis.relationship_to_inmate, v.visitor_pass_number, v.visit_status
         FROM visit v
         JOIN visitor vis ON v.visitor_id = vis.visitor_id
         WHERE v.inmate_id = ?
         ORDER BY v.visit_date DESC, v.visit_time DESC`,
        [inmateId]
      );
      const [incidents] = await pool.query(
        `SELECT inc.incident_id, inc.incident_code, inc.incident_type,
                DATE_FORMAT(inc.incident_date, '%Y-%m-%d') AS incident_date,
                inc.location, inc.severity, inc.incident_status, inc.description
         FROM incident inc
         WHERE inc.inmate_id = ?
         ORDER BY inc.incident_date DESC, inc.incident_time DESC`,
        [inmateId]
      );
      const [courtCases] = await pool.query(
        `SELECT case_id, case_number, court_name, case_type, case_status, legal_status, priority,
                DATE_FORMAT(filing_date, '%Y-%m-%d') AS filing_date,
                DATE_FORMAT(next_hearing_date, '%Y-%m-%d') AS next_hearing_date
         FROM courtcase
         WHERE inmate_id = ?
         ORDER BY filing_date DESC`,
        [inmateId]
      );
      const [courtHearings] = await pool.query(
        `SELECT h.hearing_id, h.hearing_code, c.case_number,
                DATE_FORMAT(h.hearing_date, '%Y-%m-%d') AS hearing_date,
                h.hearing_time, h.court_name, h.hearing_type, h.hearing_status,
                COALESCE(h.outcome, '—') AS outcome
         FROM courthearing h
         JOIN courtcase c ON h.case_id = c.case_id
         WHERE c.inmate_id = ?
         ORDER BY h.hearing_date DESC, h.hearing_time DESC`,
        [inmateId]
      );
      const [legalDocs] = await pool.query(
        `SELECT document_id, document_reference, document_type, title, verification_status,
                DATE_FORMAT(created_at, '%Y-%m-%d') AS uploaded_date
         FROM legal_document
         WHERE inmate_id = ?
         ORDER BY created_at DESC`,
        [inmateId]
      );
      const [rehabRows] = await pool.query(
        `SELECT pe.enrollment_id, pe.enrollment_code, rp.program_name, rp.program_type,
                DATE_FORMAT(pe.enrollment_date, '%Y-%m-%d') AS enrollment_date,
                pe.completion_status, COALESCE(pe.overall_progress, '—') AS overall_progress,
                COALESCE(pe.skills_acquired, '—') AS skills_acquired
         FROM programenrollment pe
         JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
         WHERE pe.inmate_id = ?
         ORDER BY pe.enrollment_date DESC`,
        [inmateId]
      );

      sections.push(
        {
          key: 'admissions',
          title: 'Admission History',
          columns: ['Admission ID', 'Number', 'Date', 'Type', 'Legal Status', 'Court', 'Prison'],
          keys: ['admission_id', 'admission_number', 'admission_date', 'admission_type', 'legal_status', 'court_name', 'prison_name'],
          rows: admissions,
          emptyMessage: 'No records available.'
        },
        {
          key: 'cellAssignments',
          title: 'Cell Assignment History',
          columns: ['Assignment ID', 'Prison', 'Block', 'Cell', 'Assigned Date', 'Status', 'Assigned By'],
          keys: ['assignment_id', 'prison_name', 'block', 'cell_number', 'assigned_date', 'status', 'assigned_by_name'],
          rows: cellAssignments,
          emptyMessage: 'No records available.'
        },
        {
          key: 'transfers',
          title: 'Prison Transfer History',
          columns: ['Transfer ID', 'Reference', 'From Prison', 'To Prison', 'Request Date', 'Status', 'Reason'],
          keys: ['transfer_id', 'transfer_reference', 'from_prison', 'to_prison', 'request_date', 'transfer_status', 'transfer_reason'],
          rows: transfers,
          emptyMessage: 'No records available.'
        },
        {
          key: 'releases',
          title: 'Release Records',
          columns: ['Release ID', 'Prison', 'Release Date', 'Type', 'Authority', 'Court Order', 'Status'],
          keys: ['release_id', 'prison_name', 'release_date', 'release_type', 'release_authority', 'court_order_reference', 'release_status'],
          rows: releases,
          emptyMessage: 'No records available.'
        },
        {
          key: 'visits',
          title: 'Visit History',
          columns: ['Visit ID', 'Date', 'Time', 'Type', 'Visitor', 'Relationship', 'Pass No', 'Status'],
          keys: ['visit_id', 'visit_date', 'visit_time', 'visit_type', 'visitor_name', 'relationship_to_inmate', 'visitor_pass_number', 'visit_status'],
          rows: visits,
          emptyMessage: 'No records available.'
        },
        {
          key: 'incidents',
          title: 'Incident Records',
          columns: ['Incident ID', 'Code', 'Date', 'Type', 'Location', 'Severity', 'Status'],
          keys: ['incident_id', 'incident_code', 'incident_date', 'incident_type', 'location', 'severity', 'incident_status'],
          rows: incidents,
          emptyMessage: 'No records available.'
        },
        {
          key: 'courtCases',
          title: 'Court Cases',
          columns: ['Case ID', 'Case No', 'Court', 'Type', 'Legal Status', 'Priority', 'Filing Date', 'Status'],
          keys: ['case_id', 'case_number', 'court_name', 'case_type', 'legal_status', 'priority', 'filing_date', 'case_status'],
          rows: courtCases,
          emptyMessage: 'No records available.'
        },
        {
          key: 'courtHearings',
          title: 'Court Hearings',
          columns: ['Hearing ID', 'Case No', 'Date', 'Time', 'Court', 'Type', 'Status', 'Outcome'],
          keys: ['hearing_id', 'case_number', 'hearing_date', 'hearing_time', 'court_name', 'hearing_type', 'hearing_status', 'outcome'],
          rows: courtHearings,
          emptyMessage: 'No records available.'
        },
        {
          key: 'legalDocuments',
          title: 'Legal Documents & Verification Status',
          columns: ['Doc ID', 'Reference', 'Type', 'Title', 'Verification Status', 'Date'],
          keys: ['document_id', 'document_reference', 'document_type', 'title', 'verification_status', 'uploaded_date'],
          rows: legalDocs,
          emptyMessage: 'No records available.'
        },
        {
          key: 'medicalRecords',
          title: 'Medical & Clinical Information',
          columns: [],
          keys: [],
          rows: [],
          restrictedMessage: 'Confidential medical records are strictly restricted to Medical Officers.',
          emptyMessage: 'No records available.'
        },
        {
          key: 'rehabilitation',
          title: 'Rehabilitation Programme Enrolments & Progress',
          columns: ['Enrolment ID', 'Programme', 'Type', 'Enrolled Date', 'Status', 'Progress', 'Skills Acquired'],
          keys: ['enrollment_id', 'program_name', 'program_type', 'enrollment_date', 'completion_status', 'overall_progress', 'skills_acquired'],
          rows: rehabRows,
          emptyMessage: 'No records available.'
        }
      );

      summary.admissions = admissions.length;
      summary.cellAssignments = cellAssignments.length;
      summary.transfers = transfers.length;
      summary.releases = releases.length;
      summary.visits = visits.length;
      summary.incidents = incidents.length;
      summary.rehabilitationEnrolments = rehabRows.length;
    }

    const consolidatedRows = [];
    for (const sec of sections) {
      if (sec.restrictedMessage) {
        consolidatedRows.push({
          section: sec.title,
          reference_id: 'RESTRICTED',
          event_date: '—',
          details: sec.restrictedMessage,
          status: 'RESTRICTED'
        });
      } else if (Array.isArray(sec.entries) && sec.entries.length > 0) {
        const entryMap = Object.fromEntries(sec.entries);
        consolidatedRows.push({
          section: sec.title,
          reference_id: entryMap['Record Reference'] || '—',
          event_date: entryMap['Record Date'] || '—',
          details: sec.entries.slice(2, 6).map(([k, v]) => `${k}: ${v}`).join(' | ') || 'Recorded',
          status: entryMap['Diagnosis'] || 'RECORDED'
        });
      } else if (!sec.rows || sec.rows.length === 0) {
        consolidatedRows.push({
          section: sec.title,
          reference_id: '—',
          event_date: '—',
          details: 'No records available.',
          status: 'NONE'
        });
      } else {
        for (const r of sec.rows) {
          const refKey = sec.keys[0];
          const dateVal = r.admission_date || r.assigned_date || r.request_date || r.release_date || r.visit_date || r.incident_date || r.filing_date || r.hearing_date || r.uploaded_date || r.record_date || r.enrollment_date || '—';
          const statusVal = r.status || r.transfer_status || r.release_status || r.visit_status || r.incident_status || r.case_status || r.hearing_status || r.verification_status || r.completion_status || r.legal_status || '—';
          const summaryParts = sec.keys.slice(1, 5).map(k => r[k]).filter(v => v && v !== '—');
          consolidatedRows.push({
            section: sec.title,
            reference_id: r[refKey] || '—',
            event_date: dateVal,
            details: summaryParts.join(' | ') || 'Recorded',
            status: statusVal
          });
        }
      }
    }

    return {
      title: `${titlePrefix} — ${inmateProfile.fullName} (${inmateProfile.inmateNumber})`,
      columns: ['Section', 'Reference / ID', 'Date', 'Details', 'Status'],
      keys: ['section', 'reference_id', 'event_date', 'details', 'status'],
      rows: consolidatedRows,
      sections,
      inmateProfile,
      summary
    };
  },

  async FULL_SYSTEM_REPORT({ prisonId, startDate, endDate, role }) {
    const canViewLegal = role === 'LEGAL_OFFICER' || role === 'SYSTEM_ADMIN';
    const canViewMedical = role === 'MEDICAL_OFFICER';

    const inmatesRes = await dataEngines.PRISONER_LIST({ prisonId });
    const admissionsRes = await dataEngines.PRISONER_ADMISSIONS({ prisonId, startDate, endDate });
    const cellsRes = await dataEngines.CELL_ASSIGNMENTS({ prisonId, startDate, endDate });
    const transfersRes = await dataEngines.TRANSFER_LOG({ prisonId, startDate, endDate });
    const visitsRes = await dataEngines.VISITATION_LOG({ prisonId, startDate, endDate });
    const incidentsRes = await dataEngines.INCIDENT_LOG({ prisonId, startDate, endDate });
    const releasesRes = await dataEngines.RELEASE_RECORDS({ prisonId, startDate, endDate });
    const rehabRes = await dataEngines.REHABILITATION_SUMMARY({ prisonId, startDate, endDate });

    const sections = [
      { key: 'inmates', title: 'Inmate Population Summary', columns: inmatesRes.columns, keys: inmatesRes.keys, rows: inmatesRes.rows, emptyMessage: 'No records available.' },
      { key: 'admissions', title: 'Admission Records', columns: admissionsRes.columns, keys: admissionsRes.keys, rows: admissionsRes.rows, emptyMessage: 'No records available.' },
      { key: 'cellAssignments', title: 'Cell Assignment Records', columns: cellsRes.columns, keys: cellsRes.keys, rows: cellsRes.rows, emptyMessage: 'No records available.' },
      { key: 'transfers', title: 'Prison Transfer Records', columns: transfersRes.columns, keys: transfersRes.keys, rows: transfersRes.rows, emptyMessage: 'No records available.' },
      { key: 'releases', title: 'Release Records', columns: releasesRes.columns, keys: releasesRes.keys, rows: releasesRes.rows, emptyMessage: 'No records available.' },
      { key: 'visits', title: 'Visit Records', columns: visitsRes.columns, keys: visitsRes.keys, rows: visitsRes.rows, emptyMessage: 'No records available.' },
      { key: 'incidents', title: 'Incident Records', columns: incidentsRes.columns, keys: incidentsRes.keys, rows: incidentsRes.rows, emptyMessage: 'No records available.' },
      { key: 'rehabilitation', title: 'Rehabilitation Programmes Summary', columns: rehabRes.columns, keys: rehabRes.keys, rows: rehabRes.rows, emptyMessage: 'No records available.' }
    ];

    let courtCasesCount = 0;
    let hearingsCount = 0;
    if (canViewLegal) {
      const casesRes = await dataEngines.COURT_CASES({ prisonId, startDate, endDate });
      const hearingsRes = await dataEngines.UPCOMING_HEARINGS({ prisonId });
      courtCasesCount = casesRes.rows.length;
      hearingsCount = hearingsRes.rows.length;
      sections.push({
        key: 'courtCases',
        title: 'Court Cases',
        columns: casesRes.columns,
        keys: casesRes.keys,
        rows: casesRes.rows,
        emptyMessage: 'No records available.'
      });
      sections.push({
        key: 'upcomingHearings',
        title: 'Scheduled Court Hearings',
        columns: hearingsRes.columns,
        keys: hearingsRes.keys,
        rows: hearingsRes.rows,
        emptyMessage: 'No records available.'
      });
    } else {
      sections.push({
        key: 'courtCases',
        title: 'Court Cases & Hearings',
        columns: [],
        keys: [],
        rows: [],
        restrictedMessage: 'Confidential legal records are restricted to Legal Officers and System Administrators.'
      });
    }

    let medicalCount = 0;
    if (canViewMedical && prisonId) {
      const medRes = await dataEngines.MEDICAL_RECORDS({ prisonId, startDate, endDate });
      medicalCount = medRes.rows.length;
      sections.push({
        key: 'medicalRecords',
        title: 'Medical Records',
        columns: medRes.columns,
        keys: medRes.keys,
        rows: medRes.rows,
        emptyMessage: 'No records available.'
      });
    } else {
      sections.push({
        key: 'medicalRecords',
        title: 'Medical Records',
        columns: [],
        keys: [],
        rows: [],
        restrictedMessage: 'Confidential medical records are strictly restricted to Medical Officers.'
      });
    }

    const summaryRows = sections.map(sec => ({
      category: sec.title,
      total_records: sec.restrictedMessage ? 'Restricted' : sec.rows.length,
      access_scope: sec.restrictedMessage ? 'Role Restricted' : 'Included'
    }));

    return {
      title: 'Full System Activity & Operations Report',
      columns: ['Report Category', 'Record Count', 'Access Scope'],
      keys: ['category', 'total_records', 'access_scope'],
      rows: summaryRows,
      sections,
      summary: {
        totalInmates: inmatesRes.rows.length,
        admissions: admissionsRes.rows.length,
        cellAssignments: cellsRes.rows.length,
        transfers: transfersRes.rows.length,
        releases: releasesRes.rows.length,
        visits: visitsRes.rows.length,
        incidents: incidentsRes.rows.length,
        rehabilitationProgrammes: rehabRes.rows.length,
        ...(canViewLegal ? { courtCases: courtCasesCount, upcomingHearings: hearingsCount } : {}),
        ...(canViewMedical ? { medicalRecords: medicalCount } : {})
      }
    };
  },

  async CLINICAL_REPORT({ prisonId, inmateId, medicalRecordId, bloodGroup, medicalCondition, startDate, endDate, subType, role }) {
    if (role !== 'MEDICAL_OFFICER') {
      throw Object.assign(new Error('Confidential clinical reports are strictly restricted to Medical Officers.'), { statusCode: 403 });
    }

    const extra = [];
    const focus = String(subType || 'ALL').toUpperCase();
    if (focus === 'TREATMENTS') {
      extra.push("((m.treatment_details IS NOT NULL AND TRIM(m.treatment_details) <> '') OR (m.current_medications IS NOT NULL AND TRIM(m.current_medications) <> ''))");
    } else if (focus === 'ATTENTION_REQUIRED') {
      extra.push("(m.status = 'MONITORED' OR (m.next_checkup_date IS NOT NULL AND m.next_checkup_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)))");
    } else if (focus === 'ACTIVE_CASES') {
      extra.push("m.status = 'ACTIVE'");
    }

    const { where, params } = buildMedicalWhere(
      { prisonId, inmateId, medicalRecordId, bloodGroup, medicalCondition, startDate, endDate },
      extra
    );

    let inmateProfile = null;
    if (inmateId) {
      const [[inm]] = await pool.query(
        `SELECT i.inmate_id, i.inmate_number,
                COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS full_name,
                DATE_FORMAT(i.date_of_birth, '%Y-%m-%d') AS date_of_birth,
                i.gender, i.photo, i.prison_id, p.prison_name,
                c.block AS current_block, c.cell_number AS current_cell, i.inmate_status
         FROM inmate i
         LEFT JOIN prison p ON i.prison_id = p.prison_id
         LEFT JOIN cell c ON i.cell_id = c.cell_id
         WHERE i.inmate_id = ? AND i.prison_id = ?`,
        [inmateId, prisonId]
      );
      if (inm) {
        inmateProfile = {
          inmateId: inm.inmate_id,
          inmateNumber: inm.inmate_number,
          fullName: inm.full_name,
          dateOfBirth: inm.date_of_birth || '—',
          gender: inm.gender || '—',
          photo: inm.photo || null,
          prisonId: inm.prison_id,
          prisonName: inm.prison_name || '—',
          currentCell: inm.current_cell ? `${inm.current_block || 'Block'} - ${inm.current_cell}` : 'Unassigned',
          inmateStatus: inm.inmate_status || '—'
        };
      }
    }

    const [records] = await pool.query(
      `SELECT m.medical_record_id, m.record_reference, m.inmate_id, i.inmate_number,
              COALESCE(NULLIF(TRIM(i.full_name), ''), CONCAT(i.first_name, ' ', i.last_name)) AS inmate_name,
              p.prison_name,
              m.blood_group, m.allergies, m.medical_conditions, m.medical_history,
              m.current_medications, m.diagnosis, m.checkup_details, m.treatment_details,
              m.medical_notes, m.status,
              DATE_FORMAT(m.last_checkup_date, '%Y-%m-%d') AS last_checkup_date,
              DATE_FORMAT(m.next_checkup_date, '%Y-%m-%d') AS next_checkup_date,
              DATE_FORMAT(m.record_date, '%Y-%m-%d') AS record_date,
              COALESCE(s.full_name, '—') AS assigned_officer_name
       FROM medicalrecord m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       LEFT JOIN prison p ON m.prison_id = p.prison_id
       LEFT JOIN staff s ON m.assigned_medical_officer_id = s.staff_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.record_date DESC, m.updated_at DESC`,
      params
    );

    const hasVal = (v) => v !== null && v !== undefined && String(v).trim() !== '';

    const sections = records.length > 0
      ? records.map(rec => {
          const entries = [
            ['Record Reference', `${rec.record_reference || rec.medical_record_id} (${rec.status})`],
            ['Inmate', `${rec.inmate_name} (${rec.inmate_number})`],
            ['Facility', rec.prison_name || '—'],
            ['Record Date', rec.record_date || '—'],
            ['Assigned Medical Officer', rec.assigned_officer_name || '—']
          ];
          if (hasVal(rec.blood_group)) entries.push(['Blood Group', rec.blood_group]);
          if (hasVal(rec.allergies)) entries.push(['Allergies', rec.allergies]);
          if (hasVal(rec.medical_conditions)) entries.push(['Medical Conditions', rec.medical_conditions]);
          if (hasVal(rec.medical_history)) entries.push(['Medical History', rec.medical_history]);
          if (hasVal(rec.diagnosis)) entries.push(['Diagnosis', rec.diagnosis]);
          if (hasVal(rec.current_medications)) entries.push(['Current Medications', rec.current_medications]);
          if (hasVal(rec.checkup_details)) entries.push(['Checkup Details', rec.checkup_details]);
          if (hasVal(rec.treatment_details)) entries.push(['Treatment Details', rec.treatment_details]);
          if (hasVal(rec.medical_notes)) entries.push(['Medical Notes', rec.medical_notes]);
          if (hasVal(rec.last_checkup_date)) entries.push(['Last Checkup Date', rec.last_checkup_date]);
          if (hasVal(rec.next_checkup_date)) entries.push(['Next Checkup Date', rec.next_checkup_date]);
          return {
            key: rec.medical_record_id,
            title: `Clinical Record ${rec.record_reference || rec.medical_record_id} — ${rec.inmate_name} (${rec.inmate_number})`,
            entries
          };
        })
      : [{
          key: 'clinicalEmpty',
          title: 'Clinical Records',
          columns: [],
          keys: [],
          rows: [],
          emptyMessage: 'No recorded clinical entries matched the selected criteria.'
        }];

    const rows = records.map(rec => ({
      medical_record_id: rec.medical_record_id,
      record_reference: rec.record_reference,
      inmate_number: rec.inmate_number,
      inmate_name: rec.inmate_name,
      blood_group: hasVal(rec.blood_group) ? rec.blood_group : '—',
      allergies: hasVal(rec.allergies) ? rec.allergies : '—',
      diagnosis: hasVal(rec.diagnosis) ? rec.diagnosis : '—',
      medical_conditions: hasVal(rec.medical_conditions) ? rec.medical_conditions : '—',
      current_medications: hasVal(rec.current_medications) ? rec.current_medications : '—',
      treatment_details: hasVal(rec.treatment_details) ? rec.treatment_details : '—',
      checkup_details: hasVal(rec.checkup_details) ? rec.checkup_details : '—',
      last_checkup_date: rec.last_checkup_date || '—',
      next_checkup_date: rec.next_checkup_date || '—',
      record_date: rec.record_date || '—',
      assigned_officer_name: rec.assigned_officer_name || '—',
      status: rec.status
    }));

    const focusLabelMap = {
      ALL: 'Comprehensive Clinical Report',
      TREATMENTS: 'Clinical Treatments & Medications Report',
      ATTENTION_REQUIRED: 'Clinical Alerts & Follow-Up Report',
      ACTIVE_CASES: 'Active Clinical Cases Report'
    };

    return {
      title: inmateId && records.length
        ? `${focusLabelMap[focus] || 'Clinical Report'} — ${records[0].inmate_name} (${records[0].inmate_number})`
        : (focusLabelMap[focus] || 'Medical Department Summary Report'),
      columns: ['Record ID', 'Inmate No', 'Inmate Name', 'Blood', 'Diagnosis', 'Conditions', 'Medications', 'Treatment', 'Next Review', 'Record Date', 'Officer', 'Status'],
      keys: ['medical_record_id', 'inmate_number', 'inmate_name', 'blood_group', 'diagnosis', 'medical_conditions', 'current_medications', 'treatment_details', 'next_checkup_date', 'record_date', 'assigned_officer_name', 'status'],
      rows,
      sections,
      inmateProfile,
      summary: {
        totalClinicalRecords: records.length,
        activeCases: records.filter(r => r.status === 'ACTIVE').length,
        monitoredCases: records.filter(r => r.status === 'MONITORED').length,
        withMedications: records.filter(r => hasVal(r.current_medications)).length
      }
    };
  }
};

function buildCsvBuffer(columns, keys, rows) {
  const header = columns.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',');
  const csvRows = rows.map(row =>
    keys.map(k => {
      let v = row[k];
      if (v === null || v === undefined) v = '';
      if (v instanceof Date) v = v.toISOString().split('T')[0];
      v = String(v).replace(/"/g, '""');
      return `"${v}"`;
    }).join(',')
  );
  return Buffer.from('\uFEFF' + [header, ...csvRows].join('\n'), 'utf8');
}

// ══════════════════════════════════════════════════════════════
//  GENERATE REPORT
// ══════════════════════════════════════════════════════════════
async function generateReport({ reportType, dateFrom, dateTo, prisonId: requestedPrisonId = null, inmateId = null, medicalRecordId = null, bloodGroup = null, medicalCondition = null, programId = null, enrollmentId = null, programType = null, enrollmentStatus = null, completionStatus = null, subType = null, fileType = 'PDF', authUser, ipAddress, userAgent }) {
  const role = authUser.role;
  const catalog = REPORT_CATALOG[role];
  if (!catalog) throw Object.assign(new Error('Your role is not authorized to generate reports.'), { statusCode: 403 });

  if (CLINICAL_REPORT_TYPES.has(reportType) && role !== 'MEDICAL_OFFICER') {
    throw Object.assign(new Error('Confidential medical and clinical reports may only be generated by a Medical Officer.'), { statusCode: 403 });
  }
  if (REHAB_REPORT_TYPES.has(reportType) && role !== 'REHABILITATION_OFFICER') {
    throw Object.assign(new Error('Rehabilitation department reports may only be generated by a Rehabilitation Officer.'), { statusCode: 403 });
  }
  if (reportType === 'FULL_SYSTEM_REPORT' && role !== 'SYSTEM_ADMIN') {
    throw Object.assign(new Error('Full system reports may only be generated by a System Administrator.'), { statusCode: 403 });
  }

  const typeEntry = catalog.types.find(t => t.value === reportType);
  if (!typeEntry) throw Object.assign(new Error(`Report type "${reportType}" is not permitted for your role.`), { statusCode: 403 });

  let prisonId = await resolvePrisonId(authUser);
  let prisonName = null;

  if (inmateId && role !== 'SYSTEM_ADMIN') {
    const [[inmRow]] = await pool.query('SELECT inmate_id, prison_id FROM inmate WHERE inmate_id = ?', [inmateId]);
    if (!inmRow) {
      throw Object.assign(new Error(`Inmate "${inmateId}" was not found.`), { statusCode: 404 });
    }
    if (prisonId && inmRow.prison_id !== prisonId) {
      throw Object.assign(new Error('Access denied: selected inmate does not belong to your assigned prison.'), { statusCode: 403 });
    }
  }
  if (medicalRecordId) {
    if (role !== 'MEDICAL_OFFICER') {
      throw Object.assign(new Error('Confidential medical records may only be queried by a Medical Officer.'), { statusCode: 403 });
    }
    const [[medRecRow]] = await pool.query('SELECT medical_record_id, inmate_id, prison_id FROM medicalrecord WHERE medical_record_id = ?', [medicalRecordId]);
    if (!medRecRow) {
      throw Object.assign(new Error(`Medical record "${medicalRecordId}" was not found.`), { statusCode: 404 });
    }
    if (prisonId && medRecRow.prison_id !== prisonId) {
      throw Object.assign(new Error('Access denied: selected medical record does not belong to your assigned prison.'), { statusCode: 403 });
    }
    if (inmateId && medRecRow.inmate_id !== inmateId) {
      throw Object.assign(new Error('Selected medical record does not belong to the selected inmate.'), { statusCode: 400 });
    }
  }
  if (programId && role !== 'SYSTEM_ADMIN') {
    const [[progRow]] = await pool.query('SELECT program_id, prison_id FROM rehabilitationprogram WHERE program_id = ?', [programId]);
    if (!progRow) {
      throw Object.assign(new Error(`Rehabilitation programme "${programId}" was not found.`), { statusCode: 404 });
    }
    if (prisonId && progRow.prison_id !== prisonId) {
      throw Object.assign(new Error('Access denied: selected programme does not belong to your assigned prison.'), { statusCode: 403 });
    }
  }
  if (enrollmentId && role !== 'SYSTEM_ADMIN') {
    const [[enrRow]] = await pool.query('SELECT enrollment_id, inmate_id, prison_id FROM programenrollment WHERE enrollment_id = ?', [enrollmentId]);
    if (!enrRow) {
      throw Object.assign(new Error(`Enrolment "${enrollmentId}" was not found.`), { statusCode: 404 });
    }
    if (prisonId && enrRow.prison_id !== prisonId) {
      throw Object.assign(new Error('Access denied: selected enrolment does not belong to your assigned prison.'), { statusCode: 403 });
    }
    if (inmateId && enrRow.inmate_id !== inmateId) {
      throw Object.assign(new Error('Selected enrolment does not belong to the selected inmate.'), { statusCode: 400 });
    }
  }

  // SYSTEM_ADMIN may optionally scope a report to a specific prison from the prison table
  if (role === 'SYSTEM_ADMIN') {
    if (requestedPrisonId) {
      const [prisonRows] = await pool.query('SELECT prison_id, prison_name FROM prison WHERE prison_id = ?', [requestedPrisonId]);
      if (prisonRows.length === 0) {
        throw Object.assign(new Error(`Selected prison "${requestedPrisonId}" was not found.`), { statusCode: 400 });
      }
      prisonId = prisonRows[0].prison_id;
      prisonName = prisonRows[0].prison_name;
    } else {
      prisonName = 'All Correctional Institutions';
    }
  }

  // Get staff and prison info for metadata
  let staffName = authUser.fullName || authUser.username;
  if (authUser.staffId) {
    const [staffRows] = await pool.query(
      'SELECT s.full_name, p.prison_name FROM staff s LEFT JOIN prison p ON s.prison_id = p.prison_id WHERE s.staff_id = ?',
      [authUser.staffId]
    );
    if (staffRows.length) {
      staffName = staffRows[0].full_name;
      if (role !== 'SYSTEM_ADMIN') prisonName = staffRows[0].prison_name;
    }
  }

  const reportId = await generateNextCode('REPORT');
  await pool.execute(
    `INSERT INTO reports (report_id, report_code, report_type, report_title, date_from, date_to, file_type, status, staff_id, prison_id, user_account_id, generated_by_role)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'GENERATING', ?, ?, ?, ?)`,
    [reportId, reportId, reportType, typeEntry.label, dateFrom || null, dateTo || null, fileType, authUser.staffId || null, prisonId, authUser.userId, role]
  );

  try {
    const engine = dataEngines[reportType];
    if (!engine) throw new Error(`No data engine found for report type: ${reportType}`);

    const reportData = await engine({ prisonId, startDate: dateFrom, endDate: dateTo, inmateId, medicalRecordId, bloodGroup, medicalCondition, programId, enrollmentId, programType, enrollmentStatus, completionStatus, subType, role });
    const generatedAt = new Date().toISOString();

    // Generate file on disk
    const fileId = crypto.randomBytes(16).toString('hex');
    const ext = fileType === 'XLSX' ? 'xlsx' : fileType === 'CSV' ? 'csv' : 'pdf';
    const fileName = `${reportType.toLowerCase()}_${fileId}.${ext}`;
    const outputPath = path.join(STORAGE_DIR, fileName);

    const genOpts = {
      title: reportData.title,
      reportType,
      role,
      generatedBy: staffName,
      prisonName,
      dateFrom: dateFrom || null,
      dateTo: dateTo || null,
      columns: reportData.columns,
      keys: reportData.keys,
      rows: reportData.rows,
      summary: reportData.summary,
      sections: reportData.sections || null,
      inmateProfile: reportData.inmateProfile || null,
      outputPath
    };

    if (fileType === 'XLSX') {
      await generateReportExcel(genOpts);
    } else if (fileType === 'CSV') {
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(outputPath, buildCsvBuffer(reportData.columns, reportData.keys, reportData.rows));
    } else {
      await generateReportPdf(genOpts);
    }

    if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
      throw new Error('Generated report file could not be verified on disk.');
    }

    const snapshotPayload = {
      title: reportData.title,
      reportType,
      columns: reportData.columns,
      keys: reportData.keys,
      rows: reportData.rows,
      summary: reportData.summary,
      sections: reportData.sections || null,
      inmateProfile: reportData.inmateProfile || null,
      prisonId,
      prisonName,
      generatedBy: staffName,
      generatedByRole: role,
      dateFrom: dateFrom || null,
      dateTo: dateTo || null,
      generatedAt
    };

    await pool.execute(
      `UPDATE reports
       SET status = 'COMPLETED', file_name = ?, file_url = ?, description = ?, snapshot_data = ?
       WHERE report_id = ?`,
      [
        fileName,
        `storage/reports/${fileName}`,
        `${reportData.title} — ${reportData.rows.length} records`,
        JSON.stringify(snapshotPayload),
        reportId
      ]
    );

    await logAuditEvent({
      userId: authUser.userId,
      actionType: 'REPORT_GENERATED',
      ipAddress,
      userAgent,
      details: { reportId, reportType, fileType, prisonId, inmateId: inmateId || null, recordCount: reportData.rows.length }
    });

    return {
      reportId,
      reportCode: reportId,
      reportType,
      title: reportData.title,
      status: 'COMPLETED',
      fileType,
      generatedAt,
      generatedBy: staffName,
      generatedByRole: role,
      prisonId,
      prisonName,
      dateFrom: dateFrom || null,
      dateTo: dateTo || null,
      recordCount: reportData.rows.length,
      columns: reportData.columns,
      keys: reportData.keys,
      rows: reportData.rows,
      preview: reportData.rows.slice(0, 50),
      summary: reportData.summary,
      sections: reportData.sections || null,
      inmateProfile: reportData.inmateProfile || null,
      isRegenerated: false
    };
  } catch (err) {
    await pool.execute(
      `UPDATE reports SET status = 'FAILED', description = ? WHERE report_id = ?`,
      [`Generation failed: ${err.message}`.substring(0, 500), reportId]
    );
    throw err;
  }
}

// ══════════════════════════════════════════════════════════════
//  LIST REPORT HISTORY
// ══════════════════════════════════════════════════════════════
async function listReports({ role, prisonId, page = 1, limit = 15, search = null, reportType = null, status = null, dateFrom = null, dateTo = null, generatedBy = null }) {
  const where = ['r.generated_by_role = ?'];
  const params = [role];

  if (prisonId && role !== 'SYSTEM_ADMIN') {
    where.push('r.prison_id = ?');
    params.push(prisonId);
  }

  if (reportType) {
    where.push('r.report_type = ?');
    params.push(reportType);
  }
  if (status) {
    where.push('r.status = ?');
    params.push(status);
  }
  if (dateFrom) {
    where.push('DATE(r.generated_date) >= ?');
    params.push(dateFrom);
  }
  if (dateTo) {
    where.push('DATE(r.generated_date) <= ?');
    params.push(dateTo);
  }
  if (generatedBy && generatedBy.trim()) {
    const g = `%${generatedBy.trim()}%`;
    where.push('(u.username LIKE ? OR s.full_name LIKE ?)');
    params.push(g, g);
  }
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    where.push('(r.report_code LIKE ? OR r.report_id LIKE ? OR r.report_title LIKE ? OR u.username LIKE ? OR s.full_name LIKE ?)');
    params.push(q, q, q, q, q);
  }

  const whereSql = 'WHERE ' + where.join(' AND ');

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM reports r
     LEFT JOIN useraccount u ON r.user_account_id = u.user_id
     LEFT JOIN staff s ON r.staff_id = s.staff_id
     ${whereSql}`,
    params
  );

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (pageNum - 1) * limitNum;

  const [rows] = await pool.query(
    `SELECT r.report_id, r.report_code, r.report_type, r.report_title, r.generated_date,
            r.date_from, r.date_to, r.file_type, r.status, r.description,
            r.prison_id, r.generated_by_role,
            (r.snapshot_data IS NOT NULL) AS has_snapshot,
            p.prison_name,
            u.username AS generated_by, s.full_name AS generator_name
     FROM reports r
     LEFT JOIN prison p ON r.prison_id = p.prison_id
     LEFT JOIN useraccount u ON r.user_account_id = u.user_id
     LEFT JOIN staff s ON r.staff_id = s.staff_id
     ${whereSql}
     ORDER BY r.generated_date DESC
     LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  return {
    data: rows,
    pagination: {
      total: Number(total) || 0,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil((Number(total) || 0) / limitNum))
    }
  };
}

// ══════════════════════════════════════════════════════════════
//  GET REPORT BY ID (with authorization)
// ══════════════════════════════════════════════════════════════
async function getReportById(reportId, authUser) {
  const [rows] = await pool.query(
    `SELECT r.report_id, r.report_code, r.report_type, r.report_title, r.generated_date,
            r.date_from, r.date_to, r.file_name, r.file_type, r.status, r.description,
            r.snapshot_data, r.staff_id, r.prison_id, r.user_account_id, r.generated_by_role,
            p.prison_name,
            u.username AS generated_by, s.full_name AS generator_name
     FROM reports r
     LEFT JOIN prison p ON r.prison_id = p.prison_id
     LEFT JOIN useraccount u ON r.user_account_id = u.user_id
     LEFT JOIN staff s ON r.staff_id = s.staff_id
     WHERE r.report_id = ?`,
    [reportId]
  );
  if (!rows.length) return null;

  const report = rows[0];

  if (CLINICAL_REPORT_TYPES.has(report.report_type) || report.generated_by_role === 'MEDICAL_OFFICER') {
    if (authUser.role !== 'MEDICAL_OFFICER') {
      return null;
    }
  }

  if (REHAB_REPORT_TYPES.has(report.report_type) || report.generated_by_role === 'REHABILITATION_OFFICER') {
    if (authUser.role !== 'REHABILITATION_OFFICER') {
      return null;
    }
  }

  const userCatalog = REPORT_CATALOG[authUser.role];
  if (!userCatalog) return null;

  if (authUser.role !== 'SYSTEM_ADMIN') {
    if (report.generated_by_role !== authUser.role) {
      return null;
    }
    if (!userCatalog.types.some(t => t.value === report.report_type)) {
      return null;
    }
    const officerPrisonId = await resolvePrisonId(authUser);
    if (officerPrisonId && report.prison_id && report.prison_id !== officerPrisonId) {
      return null;
    }
  }

  return report;
}

// ══════════════════════════════════════════════════════════════
//  VIEW REPORT SNAPSHOT (exact historical snapshot or explicit legacy reconstruction)
// ══════════════════════════════════════════════════════════════
async function getReportViewData(reportId, authUser) {
  const report = await getReportById(reportId, authUser);
  if (!report) return null;

  if (report.status !== 'COMPLETED') {
    const err = new Error(`Report ${report.report_code || report.report_id} has status "${report.status}" and cannot be previewed.`);
    err.statusCode = 400;
    throw err;
  }

  const formatDateOnly = (d) => {
    if (!d) return null;
    if (d instanceof Date) return d.toISOString().split('T')[0];
    return String(d).slice(0, 10);
  };

  if (report.snapshot_data) {
    let parsed;
    try {
      parsed = JSON.parse(report.snapshot_data);
    } catch {
      parsed = null;
    }
    if (parsed && Array.isArray(parsed.columns) && Array.isArray(parsed.rows)) {
      return {
        reportId: report.report_id,
        reportCode: report.report_code || report.report_id,
        reportType: report.report_type,
        title: parsed.title || report.report_title,
        status: report.status,
        fileType: report.file_type,
        generatedAt: parsed.generatedAt || report.generated_date,
        generatedBy: parsed.generatedBy || report.generator_name || report.generated_by,
        generatedByRole: report.generated_by_role,
        prisonId: parsed.prisonId || report.prison_id,
        prisonName: parsed.prisonName || report.prison_name || (report.prison_id ? null : 'All Correctional Institutions'),
        dateFrom: parsed.dateFrom || formatDateOnly(report.date_from),
        dateTo: parsed.dateTo || formatDateOnly(report.date_to),
        recordCount: parsed.rows.length,
        columns: parsed.columns,
        keys: parsed.keys || [],
        rows: parsed.rows,
        preview: parsed.rows.slice(0, 50),
        summary: parsed.summary || {},
        sections: parsed.sections || null,
        inmateProfile: parsed.inmateProfile || null,
        isRegenerated: false
      };
    }
  }

  // Fallback for pre-migration historical rows that did not store snapshot_data
  const engine = dataEngines[report.report_type];
  if (!engine) {
    throw Object.assign(new Error('Historical report snapshot is unavailable for this report type.'), { statusCode: 404 });
  }
  const dateFrom = formatDateOnly(report.date_from);
  const dateTo = formatDateOnly(report.date_to);
  const rebuilt = await engine({
    prisonId: report.prison_id || null,
    startDate: dateFrom,
    endDate: dateTo
  });

  return {
    reportId: report.report_id,
    reportCode: report.report_code || report.report_id,
    reportType: report.report_type,
    title: rebuilt.title || report.report_title,
    status: report.status,
    fileType: report.file_type,
    generatedAt: report.generated_date,
    generatedBy: report.generator_name || report.generated_by || 'System',
    generatedByRole: report.generated_by_role,
    prisonId: report.prison_id,
    prisonName: report.prison_name || (report.prison_id ? null : 'All Correctional Institutions'),
    dateFrom,
    dateTo,
    recordCount: rebuilt.rows.length,
    columns: rebuilt.columns,
    keys: rebuilt.keys,
    rows: rebuilt.rows,
    preview: rebuilt.rows.slice(0, 50),
    summary: rebuilt.summary || {},
    isRegenerated: true
  };
}

// ══════════════════════════════════════════════════════════════
//  GET REPORT FILE PATH (with path traversal guard)
// ══════════════════════════════════════════════════════════════
function getReportFilePath(fileName) {
  const safeName = path.basename(fileName);
  const filePath = path.join(STORAGE_DIR, safeName);
  const resolved = path.resolve(filePath);

  if (!resolved.startsWith(path.resolve(STORAGE_DIR))) {
    throw Object.assign(new Error('Invalid file reference.'), { statusCode: 400 });
  }

  if (!fs.existsSync(resolved)) {
    throw Object.assign(new Error('Report file not found.'), { statusCode: 404 });
  }

  return resolved;
}

// ══════════════════════════════════════════════════════════════
//  DOWNLOAD / EXPORT ASSET (from stored file or historical snapshot)
// ══════════════════════════════════════════════════════════════
async function getReportDownloadAsset(reportId, requestedFormat, authUser) {
  const report = await getReportById(reportId, authUser);
  if (!report) {
    const err = new Error('Report not found or access denied.');
    err.statusCode = 404;
    throw err;
  }
  if (report.status !== 'COMPLETED') {
    const err = new Error('Report is not ready for download.');
    err.statusCode = 400;
    throw err;
  }

  const format = String(requestedFormat || report.file_type || 'PDF').toUpperCase();
  if (!['PDF', 'XLSX', 'CSV'].includes(format)) {
    const err = new Error('Unsupported download format requested.');
    err.statusCode = 400;
    throw err;
  }

  const genDate = report.generated_date ? new Date(report.generated_date) : new Date();
  const dateStr = Number.isNaN(genDate.getTime()) ? new Date().toISOString().split('T')[0] : genDate.toISOString().split('T')[0];
  const ext = format === 'XLSX' ? 'xlsx' : format === 'CSV' ? 'csv' : 'pdf';
  const fileName = `${report.report_type}_${dateStr}_${report.report_code || report.report_id}.${ext}`;
  const contentType = format === 'XLSX'
    ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    : format === 'CSV'
    ? 'text/csv; charset=utf-8'
    : 'application/pdf';

  // Use stored file if format matches and file exists on disk
  if (format === report.file_type && report.file_name) {
    try {
      const filePath = getReportFilePath(report.file_name);
      return { filePath, fileName, contentType, report };
    } catch {
      // Fall back to generating from snapshot if disk file missing
    }
  }

  const viewData = await getReportViewData(reportId, authUser);
  const renderOpts = {
    title: viewData.title,
    reportType: viewData.reportType,
    role: viewData.generatedByRole,
    generatedBy: viewData.generatedBy,
    prisonName: viewData.prisonName,
    dateFrom: viewData.dateFrom,
    dateTo: viewData.dateTo,
    columns: viewData.columns,
    keys: viewData.keys,
    rows: viewData.rows,
    summary: viewData.summary,
    sections: viewData.sections || null,
    inmateProfile: viewData.inmateProfile || null,
    outputPath: null
  };

  if (format === 'XLSX') {
    const { buffer } = await generateReportExcel(renderOpts);
    return { buffer, fileName, contentType, report };
  }
  if (format === 'CSV') {
    const buffer = buildCsvBuffer(viewData.columns, viewData.keys, viewData.rows);
    return { buffer, fileName, contentType, report };
  }

  const { buffer } = await generateReportPdf(renderOpts);
  return { buffer, fileName, contentType, report };
}

module.exports = {
  getReportTypesForRole,
  getInmatesForReport,
  generateReport,
  listReports,
  getReportById,
  getReportViewData,
  getReportFilePath,
  getReportDownloadAsset,
  REPORT_CATALOG,
  CLINICAL_REPORT_TYPES
};
