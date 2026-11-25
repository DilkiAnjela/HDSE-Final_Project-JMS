'use strict';

const pool = require('../config/database');
const { logAuditEvent } = require('./auditService');
const { generateReportPdf } = require('../utils/reportPdfGenerator');
const { generateReportExcel } = require('../utils/reportExcelGenerator');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const STORAGE_DIR = path.resolve(__dirname, '../../storage/reports');
if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });

// ══════════════════════════════════════════════════════════════
//  REPORT TYPE CATALOG — role-based permissions
// ══════════════════════════════════════════════════════════════
const REPORT_CATALOG = {
  SYSTEM_ADMIN: {
    label: 'Administrative Reports',
    types: [
      { value: 'STAFF_ROSTER', label: 'Staff Roster', category: 'Staff Management' },
      { value: 'USER_ACCOUNTS', label: 'User Accounts Summary', category: 'Staff Management' },
      { value: 'PRISON_OVERVIEW', label: 'Prison Overview', category: 'Institution' },
      { value: 'PRISONER_STATISTICS', label: 'Prisoner Statistics', category: 'Institution' },
      { value: 'SYSTEM_ACTIVITY_LOGS', label: 'System Activity Logs', category: 'Security' },
      { value: 'MONTHLY_MANAGEMENT_SUMMARY', label: 'Monthly Management Summary', category: 'Summary' }
    ]
  },
  PRISON_OFFICER: {
    label: 'Operational Reports',
    types: [
      { value: 'PRISONER_LIST', label: 'Prisoner List', category: 'Prisoners' },
      { value: 'PRISONER_ADMISSIONS', label: 'Prisoner Admissions', category: 'Prisoners' },
      { value: 'CELL_OCCUPANCY', label: 'Cell Occupancy Report', category: 'Accommodation' },
      { value: 'VISITATION_LOG', label: 'Visitation Log', category: 'Visitors' },
      { value: 'ROLL_CALL_REPORT', label: 'Roll Call Report', category: 'Daily Operations' },
      { value: 'INCIDENT_LOG', label: 'Incident Log', category: 'Security' },
      { value: 'TRANSFER_LOG', label: 'Transfer Log', category: 'Transfers' }
    ]
  },
  LEGAL_OFFICER: {
    label: 'Legal Reports',
    types: [
      { value: 'COURT_CASES', label: 'Court Cases Report', category: 'Cases' },
      { value: 'UPCOMING_HEARINGS', label: 'Upcoming Hearings', category: 'Hearings' },
      { value: 'COMPLETED_HEARINGS', label: 'Completed Hearings', category: 'Hearings' },
      { value: 'COURT_ORDERS', label: 'Court Orders', category: 'Documents' },
      { value: 'SENTENCE_SUMMARY', label: 'Sentence Summary', category: 'Sentencing' },
      { value: 'LEGAL_AID_ALLOCATION', label: 'Legal Aid Allocation', category: 'Representation' }
    ]
  },
  MEDICAL_OFFICER: {
    label: 'Medical Reports',
    types: [
      { value: 'MEDICAL_APPOINTMENTS', label: 'Medical Appointments', category: 'Appointments' },
      { value: 'MEDICAL_ASSESSMENTS', label: 'Medical Assessments', category: 'Assessments' },
      { value: 'TREATMENT_LOG', label: 'Treatment Log', category: 'Treatments' },
      { value: 'MEDICATION_PRESCRIPTIONS', label: 'Medication Prescriptions', category: 'Medications' },
      { value: 'MEDICAL_EMERGENCIES', label: 'Medical Emergencies', category: 'Emergencies' },
      { value: 'HOSPITAL_REFERRALS', label: 'Hospital Referrals', category: 'Referrals' }
    ]
  },
  REHABILITATION_OFFICER: {
    label: 'Rehabilitation Reports',
    types: [
      { value: 'PROGRAMME_LIST', label: 'Programme List', category: 'Programmes' },
      { value: 'PROGRAMME_ENROLLMENT', label: 'Programme Enrollment', category: 'Programmes' },
      { value: 'COUNSELLING_SUMMARY', label: 'Counselling Summary', category: 'Counselling' },
      { value: 'BEHAVIOURAL_ASSESSMENTS', label: 'Behavioural Assessments', category: 'Assessments' },
      { value: 'ATTENDANCE_REPORT', label: 'Attendance Report', category: 'Attendance' },
      { value: 'REINTEGRATION_PLANS', label: 'Reintegration Plans', category: 'Reintegration' }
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
    return rows.length ? rows[0].prison_id : 1;
  }
  return 1;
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

  async PRISONER_STATISTICS({ prisonId }) {
    const where = prisonId ? 'WHERE i.prison_id = ?' : '';
    const params = prisonId ? [prisonId] : [];
    const [rows] = await pool.query(
      `SELECT i.inmate_number, i.full_name, i.gender, i.date_of_birth, i.nationality,
              i.admission_date, i.legal_status, i.inmate_status, p.prison_name
       FROM inmate i LEFT JOIN prison p ON i.prison_id = p.prison_id ${where}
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

  async SYSTEM_ACTIVITY_LOGS({ startDate, endDate }) {
    const where = [];
    const params = [];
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
    const [[{ totalTransfers }]] = await pool.query(`SELECT COUNT(*) AS totalTransfers FROM prisontransfer WHERE created_at BETWEEN ? AND ? ${prisonId ? 'AND (prison_id = ? OR to_prison_id = ?)' : ''}`, [start, end, ...(prisonId ? [prisonId, prisonId] : [])]);

    const rows = [
      { metric: 'Active Inmates', value: totalInmates },
      { metric: 'New Admissions', value: newAdmissions },
      { metric: 'Active Staff', value: totalStaff },
      { metric: 'Incidents Reported', value: totalIncidents },
      { metric: 'Visits Recorded', value: totalVisits },
      { metric: 'Transfers Processed', value: totalTransfers }
    ];
    return {
      title: `Monthly Management Summary (${start} to ${end})`,
      columns: ['Metric', 'Value'],
      keys: ['metric', 'value'],
      rows,
      summary: { period: `${start} to ${end}`, totalInmates, newAdmissions, totalIncidents }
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
       FROM inmate i LEFT JOIN cellassignment ca ON i.inmate_id = ca.inmate_id AND ca.status = 'ACTIVE'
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
    const [rows] = await pool.query(
      `SELECT a.admission_id, i.inmate_number, i.full_name, a.admission_date, a.admission_type,
              a.committing_court, a.offense, a.sentence_duration, s.full_name AS admitted_by
       FROM admission a
       JOIN inmate i ON a.inmate_id = i.inmate_id
       LEFT JOIN staff s ON a.admitted_by = s.staff_id
       WHERE a.prison_id = ? AND a.admission_date BETWEEN ? AND ?
       ORDER BY a.admission_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Prisoner Admissions Report',
      columns: ['ID', 'Inmate No', 'Full Name', 'Date', 'Type', 'Court', 'Offense', 'Sentence', 'Admitted By'],
      keys: ['admission_id', 'inmate_number', 'full_name', 'admission_date', 'admission_type', 'committing_court', 'offense', 'sentence_duration', 'admitted_by'],
      rows,
      summary: { totalAdmissions: rows.length }
    };
  },

  async CELL_OCCUPANCY({ prisonId }) {
    const [rows] = await pool.query(
      `SELECT c.cell_id, c.block, c.cell_number, c.cell_type, c.capacity, c.status,
              COUNT(ca.assignment_id) AS current_occupancy
       FROM cell c LEFT JOIN cellassignment ca ON c.cell_id = ca.cell_id AND ca.status = 'ACTIVE'
       WHERE c.prison_id = ?
       GROUP BY c.cell_id ORDER BY c.block, c.cell_number`, [prisonId]
    );
    return {
      title: 'Cell Occupancy Report',
      columns: ['Block', 'Cell No', 'Type', 'Capacity', 'Current', 'Status'],
      keys: ['block', 'cell_number', 'cell_type', 'capacity', 'current_occupancy', 'status'],
      rows,
      summary: { totalCells: rows.length, totalCapacity: rows.reduce((s, r) => s + (r.capacity || 0), 0), totalOccupied: rows.reduce((s, r) => s + (r.current_occupancy || 0), 0) }
    };
  },

  async VISITATION_LOG({ prisonId, startDate, endDate }) {
    const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT v.visit_id, v.visit_type, v.visit_date, v.visit_time, v.visitor_pass_number,
              v.check_in_time, v.check_out_time,
              vis.full_name AS visitor_name, vis.relationship_to_inmate,
              i.inmate_number, i.full_name AS inmate_name
       FROM visit v JOIN visitor vis ON v.visitor_id = vis.visitor_id
       JOIN inmate i ON v.inmate_id = i.inmate_id
       WHERE v.prison_id = ? AND v.visit_date BETWEEN ? AND ?
       ORDER BY v.visit_date DESC, v.visit_time DESC`, [prisonId, start, end]
    );
    return {
      title: 'Visitation Log Report',
      columns: ['Visit ID', 'Type', 'Date', 'Time', 'Visitor', 'Relationship', 'Inmate No', 'Inmate Name', 'Check In', 'Check Out'],
      keys: ['visit_id', 'visit_type', 'visit_date', 'visit_time', 'visitor_name', 'relationship_to_inmate', 'inmate_number', 'inmate_name', 'check_in_time', 'check_out_time'],
      rows,
      summary: { totalVisits: rows.length }
    };
  },

  async ROLL_CALL_REPORT({ prisonId, startDate, endDate }) {
    const start = startDate || new Date().toISOString().split('T')[0];
    const end = endDate || start;
    const [rows] = await pool.query(
      `SELECT rc.roll_call_id, rc.roll_call_date, rc.shift, rc.attendance_status, rc.remarks,
              i.inmate_number, i.full_name AS inmate_name, c.block, c.cell_number
       FROM daily_roll_call rc
       JOIN inmate i ON rc.inmate_id = i.inmate_id
       LEFT JOIN cell c ON rc.cell_id = c.cell_id
       WHERE rc.prison_id = ? AND rc.roll_call_date BETWEEN ? AND ?
       ORDER BY rc.roll_call_date DESC, c.block, c.cell_number`, [prisonId, start, end]
    );
    return {
      title: 'Roll Call Report',
      columns: ['Date', 'Shift', 'Inmate No', 'Inmate Name', 'Block', 'Cell', 'Status', 'Remarks'],
      keys: ['roll_call_date', 'shift', 'inmate_number', 'inmate_name', 'block', 'cell_number', 'attendance_status', 'remarks'],
      rows,
      summary: { totalEntries: rows.length, present: rows.filter(r => r.attendance_status === 'PRESENT').length, absent: rows.filter(r => r.attendance_status === 'ABSENT').length }
    };
  },

  async INCIDENT_LOG({ prisonId, startDate, endDate }) {
    const where = ['inc.prison_id = ?'];
    const params = [prisonId];
    if (startDate) { where.push('inc.incident_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('inc.incident_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT inc.incident_id, inc.incident_type, inc.incident_date, inc.incident_time,
              inc.location, inc.severity, inc.incident_status, inc.description, inc.action_taken,
              i.inmate_number, i.full_name AS inmate_name
       FROM incident inc LEFT JOIN inmate i ON inc.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY inc.incident_date DESC, inc.incident_time DESC`, params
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
    const where = ['(pt.prison_id = ? OR pt.to_prison_id = ?)'];
    const params = [prisonId, prisonId];
    if (startDate) { where.push('pt.created_at >= ?'); params.push(startDate); }
    if (endDate) { where.push('pt.created_at <= ?'); params.push(endDate + ' 23:59:59'); }
    const [rows] = await pool.query(
      `SELECT pt.transfer_id, i.inmate_number, i.full_name AS inmate_name,
              pf.prison_name AS from_prison, pto.prison_name AS to_prison,
              pt.transfer_status, pt.transfer_reason, pt.created_at
       FROM prisontransfer pt
       JOIN inmate i ON pt.inmate_id = i.inmate_id
       LEFT JOIN prison pf ON pt.prison_id = pf.prison_id
       LEFT JOIN prison pto ON pt.to_prison_id = pto.prison_id
       WHERE ${where.join(' AND ')}
       ORDER BY pt.created_at DESC`, params
    );
    return {
      title: 'Transfer Log Report',
      columns: ['Transfer ID', 'Inmate No', 'Inmate Name', 'From Prison', 'To Prison', 'Status', 'Reason', 'Date'],
      keys: ['transfer_id', 'inmate_number', 'inmate_name', 'from_prison', 'to_prison', 'transfer_status', 'transfer_reason', 'created_at'],
      rows,
      summary: { totalTransfers: rows.length, pending: rows.filter(r => r.transfer_status === 'PENDING').length }
    };
  },

  // ─── LEGAL OFFICER ───
  async COURT_CASES({ prisonId, startDate, endDate }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('(c.prison_id = ? OR c.prison_id IS NULL)'); params.push(prisonId); }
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
    if (prisonId) { where.push('(c.prison_id = ? OR c.prison_id IS NULL)'); params.push(prisonId); }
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
    if (prisonId) { where.push('(c.prison_id = ? OR c.prison_id IS NULL)'); params.push(prisonId); }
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
    if (prisonId) { where.push('(d.prison_id = ? OR d.prison_id IS NULL)'); params.push(prisonId); }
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
    if (prisonId) { where.push('(i.prison_id = ? OR i.prison_id IS NULL)'); params.push(prisonId); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT i.inmate_number, i.full_name, i.legal_status, i.admission_date,
              c.case_number, c.case_type, c.case_status,
              r.sentence_start_date, r.sentence_completion_date, r.release_type
       FROM inmate i
       LEFT JOIN courtcase c ON i.inmate_id = c.inmate_id
       LEFT JOIN releases r ON i.inmate_id = r.inmate_id
       ${whereSql}
       ORDER BY i.full_name`, params
    );
    return {
      title: 'Sentence Summary Report',
      columns: ['Inmate No', 'Full Name', 'Legal Status', 'Admission', 'Case No', 'Case Type', 'Case Status', 'Sentence Start', 'Completion', 'Release Type'],
      keys: ['inmate_number', 'full_name', 'legal_status', 'admission_date', 'case_number', 'case_type', 'case_status', 'sentence_start_date', 'sentence_completion_date', 'release_type'],
      rows,
      summary: { totalRecords: rows.length }
    };
  },

  async LEGAL_AID_ALLOCATION({ prisonId }) {
    const where = [];
    const params = [];
    if (prisonId) { where.push('(lr.prison_id = ? OR lr.prison_id IS NULL)'); params.push(prisonId); }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT lr.representation_id, lr.representation_type, lr.lawyer_name, lr.organization,
              lr.status, lr.assigned_date, i.inmate_number, i.full_name AS inmate_name
       FROM legal_representation lr
       JOIN inmate i ON lr.inmate_id = i.inmate_id
       ${whereSql}
       ORDER BY lr.assigned_date DESC`, params
    );
    return {
      title: 'Legal Aid Allocation Report',
      columns: ['ID', 'Type', 'Lawyer', 'Organization', 'Status', 'Assigned Date', 'Inmate No', 'Inmate Name'],
      keys: ['representation_id', 'representation_type', 'lawyer_name', 'organization', 'status', 'assigned_date', 'inmate_number', 'inmate_name'],
      rows,
      summary: { totalAllocations: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  // ─── MEDICAL OFFICER ───
  async MEDICAL_APPOINTMENTS({ prisonId, startDate, endDate }) {
    const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT a.appointment_id, a.appointment_date, a.appointment_time, a.appointment_type, a.status,
              a.reason, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS officer_name
       FROM medical_appointment a
       JOIN inmate i ON a.inmate_id = i.inmate_id
       JOIN staff s ON a.medical_officer_id = s.staff_id
       WHERE a.prison_id = ? AND a.appointment_date BETWEEN ? AND ?
       ORDER BY a.appointment_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Medical Appointments Report',
      columns: ['ID', 'Date', 'Time', 'Type', 'Status', 'Reason', 'Inmate No', 'Inmate Name', 'Officer'],
      keys: ['appointment_id', 'appointment_date', 'appointment_time', 'appointment_type', 'status', 'reason', 'inmate_number', 'inmate_name', 'officer_name'],
      rows,
      summary: { total: rows.length, completed: rows.filter(r => r.status === 'COMPLETED').length, scheduled: rows.filter(r => r.status === 'SCHEDULED').length }
    };
  },

  async MEDICAL_ASSESSMENTS({ prisonId, startDate, endDate }) {
    const start = startDate || '2026-01-01';
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT a.assessment_id, a.assessment_date, a.assessment_type, a.bmi, a.blood_pressure,
              a.overall_health_status, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS assessor_name
       FROM medical_assessment a
       JOIN inmate i ON a.inmate_id = i.inmate_id
       JOIN staff s ON a.assessed_by = s.staff_id
       WHERE a.prison_id = ? AND a.assessment_date BETWEEN ? AND ?
       ORDER BY a.assessment_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Medical Assessments Report',
      columns: ['ID', 'Date', 'Type', 'BMI', 'BP', 'Health Status', 'Inmate No', 'Inmate Name', 'Assessor'],
      keys: ['assessment_id', 'assessment_date', 'assessment_type', 'bmi', 'blood_pressure', 'overall_health_status', 'inmate_number', 'inmate_name', 'assessor_name'],
      rows,
      summary: { totalAssessments: rows.length }
    };
  },

  async TREATMENT_LOG({ prisonId, startDate, endDate }) {
    const start = startDate || '2026-01-01';
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT t.treatment_id, t.treatment_type, t.diagnosis, t.start_date, t.end_date, t.status,
              i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS officer_name
       FROM medical_treatment t
       JOIN inmate i ON t.inmate_id = i.inmate_id
       JOIN staff s ON t.medical_officer_id = s.staff_id
       WHERE t.prison_id = ? AND t.start_date BETWEEN ? AND ?
       ORDER BY t.start_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Treatment Log Report',
      columns: ['ID', 'Type', 'Diagnosis', 'Start', 'End', 'Status', 'Inmate No', 'Inmate Name', 'Officer'],
      keys: ['treatment_id', 'treatment_type', 'diagnosis', 'start_date', 'end_date', 'status', 'inmate_number', 'inmate_name', 'officer_name'],
      rows,
      summary: { total: rows.length, inProgress: rows.filter(r => r.status === 'IN_PROGRESS').length, completed: rows.filter(r => r.status === 'COMPLETED').length }
    };
  },

  async MEDICATION_PRESCRIPTIONS({ prisonId, startDate, endDate }) {
    const start = startDate || '2026-01-01';
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT m.medication_id, m.medication_name, m.dosage, m.frequency, m.start_date, m.end_date, m.status,
              i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS prescribed_by
       FROM medical_medication m
       JOIN inmate i ON m.inmate_id = i.inmate_id
       JOIN staff s ON m.prescribed_by = s.staff_id
       WHERE m.prison_id = ? AND m.start_date BETWEEN ? AND ?
       ORDER BY m.start_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Medication Prescriptions Report',
      columns: ['ID', 'Medication', 'Dosage', 'Frequency', 'Start', 'End', 'Status', 'Inmate No', 'Inmate Name', 'Prescribed By'],
      keys: ['medication_id', 'medication_name', 'dosage', 'frequency', 'start_date', 'end_date', 'status', 'inmate_number', 'inmate_name', 'prescribed_by'],
      rows,
      summary: { total: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  async MEDICAL_EMERGENCIES({ prisonId, startDate, endDate }) {
    const start = startDate || '2026-01-01';
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT e.emergency_id, e.emergency_type, e.priority, e.status, e.reported_at, e.description,
              i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS reported_by_name
       FROM medical_emergency e
       JOIN inmate i ON e.inmate_id = i.inmate_id
       JOIN staff s ON e.reported_by = s.staff_id
       WHERE e.prison_id = ? AND DATE(e.reported_at) BETWEEN ? AND ?
       ORDER BY e.reported_at DESC`, [prisonId, start, end]
    );
    return {
      title: 'Medical Emergencies Report',
      columns: ['ID', 'Type', 'Priority', 'Status', 'Reported At', 'Inmate No', 'Inmate Name', 'Reported By'],
      keys: ['emergency_id', 'emergency_type', 'priority', 'status', 'reported_at', 'inmate_number', 'inmate_name', 'reported_by_name'],
      rows,
      summary: { total: rows.length, critical: rows.filter(r => r.priority === 'CRITICAL').length, resolved: rows.filter(r => r.status === 'RESOLVED' || r.status === 'CLOSED').length }
    };
  },

  async HOSPITAL_REFERRALS({ prisonId, startDate, endDate }) {
    const start = startDate || '2026-01-01';
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT r.referral_id, r.referral_date, r.hospital_name, r.department, r.reason, r.status,
              i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS referred_by_name
       FROM medical_referral r
       JOIN inmate i ON r.inmate_id = i.inmate_id
       JOIN staff s ON r.referred_by = s.staff_id
       WHERE r.prison_id = ? AND r.referral_date BETWEEN ? AND ?
       ORDER BY r.referral_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Hospital Referrals Report',
      columns: ['ID', 'Date', 'Hospital', 'Department', 'Reason', 'Status', 'Inmate No', 'Inmate Name', 'Referred By'],
      keys: ['referral_id', 'referral_date', 'hospital_name', 'department', 'reason', 'status', 'inmate_number', 'inmate_name', 'referred_by_name'],
      rows,
      summary: { total: rows.length, pending: rows.filter(r => r.status === 'PENDING').length, completed: rows.filter(r => r.status === 'COMPLETED').length }
    };
  },

  // ─── REHABILITATION OFFICER ───
  async PROGRAMME_LIST({ prisonId, startDate, endDate }) {
    const where = ['rp.prison_id = ?'];
    const params = [prisonId];
    if (startDate) { where.push('rp.start_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('rp.start_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT rp.program_id, rp.program_name, rp.program_category, rp.start_date, rp.end_date, rp.status,
              rp.capacity, COUNT(pe.enrollment_id) AS enrolled
       FROM rehabilitationprogram rp
       LEFT JOIN programenrollment pe ON rp.program_id = pe.program_id
       WHERE ${where.join(' AND ')}
       GROUP BY rp.program_id
       ORDER BY rp.start_date DESC`, params
    );
    return {
      title: 'Programme List Report',
      columns: ['ID', 'Programme Name', 'Category', 'Start', 'End', 'Status', 'Capacity', 'Enrolled'],
      keys: ['program_id', 'program_name', 'program_category', 'start_date', 'end_date', 'status', 'capacity', 'enrolled'],
      rows,
      summary: { total: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  },

  async PROGRAMME_ENROLLMENT({ prisonId, startDate, endDate }) {
    const where = ['pe.prison_id = ?'];
    const params = [prisonId];
    if (startDate) { where.push('pe.enrollment_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('pe.enrollment_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT pe.enrollment_id, pe.enrollment_date, pe.completion_status,
              rp.program_name, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
       FROM programenrollment pe
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE ${where.join(' AND ')}
       ORDER BY pe.enrollment_date DESC`, params
    );
    return {
      title: 'Programme Enrollment Report',
      columns: ['Enrollment ID', 'Date', 'Programme', 'Inmate No', 'Inmate Name', 'Status'],
      keys: ['enrollment_id', 'enrollment_date', 'program_name', 'inmate_number', 'inmate_name', 'completion_status'],
      rows,
      summary: { total: rows.length, inProgress: rows.filter(r => r.completion_status === 'IN_PROGRESS').length, completed: rows.filter(r => r.completion_status === 'COMPLETED').length }
    };
  },

  async COUNSELLING_SUMMARY({ prisonId, startDate, endDate }) {
    const start = startDate || '2026-01-01';
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT cs.session_id, cs.session_date, cs.session_type, cs.status,
              i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS officer_name
       FROM rehab_counselling_session cs
       JOIN inmate i ON cs.inmate_id = i.inmate_id
       JOIN staff s ON cs.officer_id = s.staff_id
       WHERE cs.prison_id = ? AND cs.session_date BETWEEN ? AND ?
       ORDER BY cs.session_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Counselling Summary Report',
      columns: ['Session ID', 'Date', 'Type', 'Status', 'Inmate No', 'Inmate Name', 'Officer'],
      keys: ['session_id', 'session_date', 'session_type', 'status', 'inmate_number', 'inmate_name', 'officer_name'],
      rows,
      summary: { total: rows.length, completed: rows.filter(r => r.status === 'COMPLETED').length, scheduled: rows.filter(r => r.status === 'SCHEDULED').length }
    };
  },

  async BEHAVIOURAL_ASSESSMENTS({ prisonId, startDate, endDate }) {
    const start = startDate || '2026-01-01';
    const end = endDate || new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      `SELECT ba.assessment_id, ba.assessment_date, ba.assessment_type, ba.risk_level, ba.status,
              i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS assessor_name
       FROM rehab_behavioural_assessment ba
       JOIN inmate i ON ba.inmate_id = i.inmate_id
       JOIN staff s ON ba.assessed_by = s.staff_id
       WHERE ba.prison_id = ? AND ba.assessment_date BETWEEN ? AND ?
       ORDER BY ba.assessment_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Behavioural Assessments Report',
      columns: ['ID', 'Date', 'Type', 'Risk Level', 'Status', 'Inmate No', 'Inmate Name', 'Assessor'],
      keys: ['assessment_id', 'assessment_date', 'assessment_type', 'risk_level', 'status', 'inmate_number', 'inmate_name', 'assessor_name'],
      rows,
      summary: { total: rows.length, highRisk: rows.filter(r => r.risk_level === 'HIGH' || r.risk_level === 'CRITICAL').length }
    };
  },

  async ATTENDANCE_REPORT({ prisonId, startDate, endDate }) {
    const start = startDate || new Date().toISOString().split('T')[0];
    const end = endDate || start;
    const [rows] = await pool.query(
      `SELECT rpa.attendance_id, rpa.session_date, rpa.attendance_status,
              rp.program_name, i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name
       FROM rehab_programme_attendance rpa
       JOIN programenrollment pe ON rpa.enrollment_id = pe.enrollment_id
       JOIN rehabilitationprogram rp ON pe.program_id = rp.program_id
       JOIN inmate i ON pe.inmate_id = i.inmate_id
       WHERE rpa.prison_id = ? AND rpa.session_date BETWEEN ? AND ?
       ORDER BY rpa.session_date DESC`, [prisonId, start, end]
    );
    return {
      title: 'Attendance Report',
      columns: ['ID', 'Date', 'Programme', 'Inmate No', 'Inmate Name', 'Status'],
      keys: ['attendance_id', 'session_date', 'program_name', 'inmate_number', 'inmate_name', 'attendance_status'],
      rows,
      summary: { total: rows.length, present: rows.filter(r => r.attendance_status === 'PRESENT').length, absent: rows.filter(r => r.attendance_status === 'ABSENT').length }
    };
  },

  async REINTEGRATION_PLANS({ prisonId, startDate, endDate }) {
    const where = ['rp.prison_id = ?'];
    const params = [prisonId];
    if (startDate) { where.push('rp.plan_date >= ?'); params.push(startDate); }
    if (endDate) { where.push('rp.plan_date <= ?'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT rp.plan_id, rp.plan_date, rp.status, rp.plan_type,
              i.inmate_number, CONCAT(i.first_name, ' ', i.last_name) AS inmate_name,
              s.full_name AS officer_name
       FROM rehab_reintegration_plan rp
       JOIN inmate i ON rp.inmate_id = i.inmate_id
       JOIN staff s ON rp.assigned_officer_id = s.staff_id
       WHERE ${where.join(' AND ')}
       ORDER BY rp.plan_date DESC`, params
    );
    return {
      title: 'Reintegration Plans Report',
      columns: ['Plan ID', 'Date', 'Type', 'Status', 'Inmate No', 'Inmate Name', 'Officer'],
      keys: ['plan_id', 'plan_date', 'plan_type', 'status', 'inmate_number', 'inmate_name', 'officer_name'],
      rows,
      summary: { total: rows.length, active: rows.filter(r => r.status === 'ACTIVE').length }
    };
  }
};

// ══════════════════════════════════════════════════════════════
//  GENERATE REPORT
// ══════════════════════════════════════════════════════════════
async function generateReport({ reportType, dateFrom, dateTo, fileType = 'PDF', authUser, ipAddress, userAgent }) {
  const role = authUser.role;
  const catalog = REPORT_CATALOG[role];
  if (!catalog) throw Object.assign(new Error('Your role is not authorized to generate reports.'), { statusCode: 403 });

  const typeEntry = catalog.types.find(t => t.value === reportType);
  if (!typeEntry) throw Object.assign(new Error(`Report type "${reportType}" is not permitted for your role.`), { statusCode: 403 });

  const prisonId = await resolvePrisonId(authUser);

  // Get staff and prison info for metadata
  let staffName = authUser.username;
  let prisonName = null;
  if (authUser.staffId) {
    const [staffRows] = await pool.query(
      'SELECT s.full_name, p.prison_name FROM staff s LEFT JOIN prison p ON s.prison_id = p.prison_id WHERE s.staff_id = ?',
      [authUser.staffId]
    );
    if (staffRows.length) {
      staffName = staffRows[0].full_name;
      prisonName = staffRows[0].prison_name;
    }
  }

  // Insert initial metadata record
  const [insertResult] = await pool.execute(
    `INSERT INTO reports (report_type, report_title, date_from, date_to, file_type, status, staff_id, prison_id, user_account_id, generated_by_role)
     VALUES (?, ?, ?, ?, ?, 'GENERATING', ?, ?, ?, ?)`,
    [reportType, typeEntry.label, dateFrom || null, dateTo || null, fileType, authUser.staffId || null, prisonId, authUser.userId, role]
  );
  const reportId = insertResult.insertId;

  try {
    // Execute data engine
    const engine = dataEngines[reportType];
    if (!engine) throw new Error(`No data engine found for report type: ${reportType}`);

    const reportData = await engine({ prisonId, startDate: dateFrom, endDate: dateTo });

    // Generate file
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
      outputPath
    };

    if (fileType === 'XLSX') {
      await generateReportExcel(genOpts);
    } else if (fileType === 'CSV') {
      // Simple CSV export
      const header = reportData.columns.join(',');
      const csvRows = reportData.rows.map(row =>
        reportData.keys.map(k => {
          let v = row[k];
          if (v === null || v === undefined) v = '';
          if (v instanceof Date) v = v.toISOString().split('T')[0];
          v = String(v).replace(/"/g, '""');
          return `"${v}"`;
        }).join(',')
      );
      fs.writeFileSync(outputPath, header + '\n' + csvRows.join('\n'), 'utf8');
    } else {
      await generateReportPdf(genOpts);
    }

    // Update metadata to COMPLETED
    await pool.execute(
      `UPDATE reports SET status = 'COMPLETED', file_name = ?, file_url = ?, description = ?
       WHERE report_id = ?`,
      [fileName, `storage/reports/${fileName}`, `${reportData.title} — ${reportData.rows.length} records`, reportId]
    );

    // Audit log
    await logAuditEvent({
      userId: authUser.userId,
      actionType: 'REPORT_GENERATED',
      ipAddress,
      userAgent,
      details: { reportId, reportType, fileType, recordCount: reportData.rows.length }
    });

    return {
      reportId,
      reportType,
      title: reportData.title,
      status: 'COMPLETED',
      fileType,
      fileName,
      recordCount: reportData.rows.length,
      columns: reportData.columns,
      keys: reportData.keys,
      preview: reportData.rows.slice(0, 50),
      summary: reportData.summary
    };
  } catch (err) {
    // Mark as FAILED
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
async function listReports({ role, prisonId, userId, page = 1, limit = 15, reportType, status }) {
  const where = ['r.generated_by_role = ?'];
  const params = [role];

  if (prisonId) {
    where.push('(r.prison_id = ? OR r.prison_id IS NULL)');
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

  const whereSql = 'WHERE ' + where.join(' AND ');

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM reports r ${whereSql}`, params
  );

  const offset = (Number(page) - 1) * Number(limit);
  const [rows] = await pool.query(
    `SELECT r.report_id, r.report_type, r.report_title, r.generated_date,
            r.date_from, r.date_to, r.file_type, r.status, r.description,
            r.generated_by_role, r.file_name,
            u.username AS generated_by, s.full_name AS generator_name
     FROM reports r
     LEFT JOIN useraccount u ON r.user_account_id = u.user_id
     LEFT JOIN staff s ON r.staff_id = s.staff_id
     ${whereSql}
     ORDER BY r.generated_date DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    data: rows,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)) || 1
    }
  };
}

// ══════════════════════════════════════════════════════════════
//  GET REPORT BY ID
// ══════════════════════════════════════════════════════════════
async function getReportById(reportId, authUser) {
  const [rows] = await pool.query(
    `SELECT r.*, u.username AS generated_by, s.full_name AS generator_name
     FROM reports r
     LEFT JOIN useraccount u ON r.user_account_id = u.user_id
     LEFT JOIN staff s ON r.staff_id = s.staff_id
     WHERE r.report_id = ?`,
    [reportId]
  );
  if (!rows.length) return null;

  const report = rows[0];

  // Role-based access check: only own role or SYSTEM_ADMIN
  if (authUser.role !== 'SYSTEM_ADMIN' && report.generated_by_role !== authUser.role) {
    return null;
  }

  return report;
}

// ══════════════════════════════════════════════════════════════
//  GET REPORT FILE PATH (with path traversal guard)
// ══════════════════════════════════════════════════════════════
function getReportFilePath(fileName) {
  const safeName = path.basename(fileName); // prevent traversal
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

module.exports = {
  getReportTypesForRole,
  generateReport,
  listReports,
  getReportById,
  getReportFilePath,
  REPORT_CATALOG
};
