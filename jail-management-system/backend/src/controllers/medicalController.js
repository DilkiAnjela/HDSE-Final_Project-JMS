'use strict';

const medicalService = require('../services/medicalService');
const pool = require('../config/database');

// Helper to get staffId and prisonId from session user
async function getStaffContext(req) {
  const user = req.session?.authenticatedUser || req.user || {};
  const staffId = user.staffId || user.staff_id;
  if (!staffId) {
    throw new Error('User has no associated staff profile.');
  }

  let prisonId = user.prisonId || user.prison_id;
  if (!prisonId) {
    const [rows] = await pool.query('SELECT prison_id FROM staff WHERE staff_id = ?', [staffId]);
    prisonId = rows.length ? rows[0].prison_id : 1;
  }
  return { staffId, prisonId };
}

exports.getOverview = async (req, res, next) => {
  try {
    const { staffId } = await getStaffContext(req);
    const overview = await medicalService.getMedicalOverview(staffId);
    return res.json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
};

exports.getStatistics = async (req, res, next) => {
  try {
    const { staffId } = await getStaffContext(req);
    const statistics = await medicalService.getMedicalStatistics(staffId);
    return res.json({ success: true, data: statistics });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const { staffId } = await getStaffContext(req);
    const profile = await medicalService.getMedicalOfficerProfile(staffId);
    return res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
};

exports.getInmates = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const search = req.query.search || '';
    const inmates = await medicalService.getInmatesList(prisonId, search);
    return res.json({ success: true, data: inmates });
  } catch (err) {
    next(err);
  }
};

// Medical Records
exports.listMedicalRecords = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { search, status, page, limit } = req.query;
    const result = await medicalService.listMedicalRecords({
      prisonId,
      search,
      status,
      page,
      limit
    });
    return res.json({ success: true, data: result.records, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.getMedicalRecord = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const record = await medicalService.getMedicalRecordById(req.params.id, prisonId);
    return res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

exports.createMedicalRecord = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id) {
      return res.status(400).json({ success: false, message: 'Inmate ID is required.' });
    }
    const record = await medicalService.createMedicalRecord(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Medical record created successfully.', data: record });
  } catch (err) {
    next(err);
  }
};

exports.updateMedicalRecord = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const record = await medicalService.updateMedicalRecord(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Medical record updated successfully.', data: record });
  } catch (err) {
    next(err);
  }
};

// Health Assessments
exports.listAssessments = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { search, page, limit } = req.query;
    const result = await medicalService.listAssessments({ prisonId, search, page, limit });
    return res.json({ success: true, data: result.assessments, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.createAssessment = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.assessment_summary) {
      return res.status(400).json({ success: false, message: 'Inmate ID and assessment summary are required.' });
    }
    const assessment = await medicalService.createAssessment(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Health assessment recorded successfully.', data: assessment });
  } catch (err) {
    next(err);
  }
};

// Medical History (Chronological timeline per inmate)
exports.getInmateMedicalHistory = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const history = await medicalService.getInmateMedicalHistory(req.params.inmateId, prisonId);
    return res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
};

// Appointments
exports.listAppointments = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { status, search, date, page, limit } = req.query;
    const result = await medicalService.listAppointments({ prisonId, status, search, date, page, limit });
    return res.json({ success: true, data: result.appointments, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.scheduleAppointment = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.appointment_date || !req.body.appointment_time) {
      return res.status(400).json({ success: false, message: 'Inmate ID, date, and time are required.' });
    }
    const appointment = await medicalService.scheduleAppointment(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Appointment scheduled successfully.', data: appointment });
  } catch (err) {
    next(err);
  }
};

exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const appointment = await medicalService.updateAppointmentStatus(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Appointment updated successfully.', data: appointment });
  } catch (err) {
    next(err);
  }
};

// Medications
exports.listMedications = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { status, search, page, limit } = req.query;
    const result = await medicalService.listMedications({ prisonId, status, search, page, limit });
    return res.json({ success: true, data: result.medications, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.prescribeMedication = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.medication_name || !req.body.dosage || !req.body.frequency) {
      return res.status(400).json({ success: false, message: 'Inmate ID, medication name, dosage, and frequency are required.' });
    }
    const medication = await medicalService.prescribeMedication(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Medication prescribed successfully.', data: medication });
  } catch (err) {
    next(err);
  }
};

exports.updateMedicationStatus = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const medication = await medicalService.updateMedicationStatus(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Medication record updated successfully.', data: medication });
  } catch (err) {
    next(err);
  }
};

// Treatments
exports.listTreatments = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { status, search, page, limit } = req.query;
    const result = await medicalService.listTreatments({ prisonId, status, search, page, limit });
    return res.json({ success: true, data: result.treatments, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.createTreatment = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.diagnosis) {
      return res.status(400).json({ success: false, message: 'Inmate ID and diagnosis are required.' });
    }
    const treatment = await medicalService.createTreatment(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Treatment record created successfully.', data: treatment });
  } catch (err) {
    next(err);
  }
};

exports.updateTreatment = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const treatment = await medicalService.updateTreatment(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Treatment record updated successfully.', data: treatment });
  } catch (err) {
    next(err);
  }
};

// Emergencies
exports.listEmergencies = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { status, priority, search, page, limit } = req.query;
    const result = await medicalService.listEmergencies({ prisonId, status, priority, search, page, limit });
    return res.json({ success: true, data: result.emergencies, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.createEmergency = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.location) {
      return res.status(400).json({ success: false, message: 'Inmate ID and emergency location are required.' });
    }
    const emergency = await medicalService.createEmergency(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Emergency case logged successfully.', data: emergency });
  } catch (err) {
    next(err);
  }
};

exports.updateEmergency = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const emergency = await medicalService.updateEmergency(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Emergency case updated successfully.', data: emergency });
  } catch (err) {
    next(err);
  }
};

// Hospital Referrals
exports.listReferrals = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { status, search, page, limit } = req.query;
    const result = await medicalService.listReferrals({ prisonId, status, search, page, limit });
    return res.json({ success: true, data: result.referrals, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.createReferral = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.hospital_name || !req.body.reason_for_referral) {
      return res.status(400).json({ success: false, message: 'Inmate ID, hospital name, and reason for referral are required.' });
    }
    const referral = await medicalService.createReferral(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Hospital referral logged successfully.', data: referral });
  } catch (err) {
    next(err);
  }
};

exports.updateReferral = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const referral = await medicalService.updateReferral(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Hospital referral updated successfully.', data: referral });
  } catch (err) {
    next(err);
  }
};

// Reports
exports.getReports = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { reportType, startDate, endDate } = req.query;
    const reports = await medicalService.getMedicalReports({ prisonId, reportType, startDate, endDate });
    return res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
};

// Notifications
exports.getNotifications = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const result = await medicalService.getNotifications(staffId, prisonId);
    return res.json({ success: true, data: result.notifications, unreadCount: result.unreadCount });
  } catch (err) {
    next(err);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    const { staffId } = await getStaffContext(req);
    await medicalService.markNotificationRead(req.params.id, staffId);
    return res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
};

exports.markAllNotificationsRead = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    await medicalService.markAllNotificationsRead(staffId, prisonId);
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
};
