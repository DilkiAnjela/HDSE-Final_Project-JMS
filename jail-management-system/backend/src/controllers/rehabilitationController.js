'use strict';

const rehabilitationService = require('../services/rehabilitationService');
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
    const overview = await rehabilitationService.getRehabilitationOverview(staffId);
    return res.json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
};

exports.getStatistics = async (req, res, next) => {
  try {
    const { staffId } = await getStaffContext(req);
    const statistics = await rehabilitationService.getRehabilitationStatistics(staffId);
    return res.json({ success: true, data: statistics });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const { staffId } = await getStaffContext(req);
    const profile = await rehabilitationService.getRehabilitationOfficerProfile(staffId);
    return res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
};

exports.getInmates = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const search = req.query.search || '';
    const inmates = await rehabilitationService.getInmatesList(prisonId, search);
    return res.json({ success: true, data: inmates });
  } catch (err) {
    next(err);
  }
};

// Profiles
exports.listProfiles = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { search, riskLevel, progressStatus, page, limit } = req.query;
    const result = await rehabilitationService.listProfiles({
      prisonId,
      search,
      riskLevel,
      progressStatus,
      page,
      limit
    });
    return res.json({ success: true, data: result.profiles, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.getProfileById = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const profile = await rehabilitationService.getProfileById(req.params.id, prisonId);
    return res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
};

exports.createProfile = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id) {
      return res.status(400).json({ success: false, message: 'Inmate ID is required.' });
    }
    const profile = await rehabilitationService.createProfile(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Rehabilitation profile created successfully.', data: profile });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const profile = await rehabilitationService.updateProfile(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Rehabilitation profile updated successfully.', data: profile });
  } catch (err) {
    next(err);
  }
};

// Programmes
exports.listProgrammes = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { search, category, status, page, limit } = req.query;
    const result = await rehabilitationService.listProgrammes({
      prisonId,
      search,
      category,
      status,
      page,
      limit
    });
    return res.json({ success: true, data: result.programmes, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.getProgrammeById = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const programme = await rehabilitationService.getProgrammeById(req.params.id, prisonId);
    return res.json({ success: true, data: programme });
  } catch (err) {
    next(err);
  }
};

exports.createProgramme = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.program_name) {
      return res.status(400).json({ success: false, message: 'Programme name is required.' });
    }
    const programme = await rehabilitationService.createProgramme(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Programme created successfully.', data: programme });
  } catch (err) {
    next(err);
  }
};

exports.updateProgramme = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const programme = await rehabilitationService.updateProgramme(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Programme updated successfully.', data: programme });
  } catch (err) {
    next(err);
  }
};

// Enrollments
exports.listEnrollments = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { programId, status, page, limit } = req.query;
    const result = await rehabilitationService.listEnrollments({
      prisonId,
      programId,
      status,
      page,
      limit
    });
    return res.json({ success: true, data: result.enrollments, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.enrollPrisoner = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.program_id || !req.body.inmate_id) {
      return res.status(400).json({ success: false, message: 'Program ID and Inmate ID are required.' });
    }
    const enrollment = await rehabilitationService.enrollPrisoner(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Prisoner enrolled successfully.', data: enrollment });
  } catch (err) {
    next(err);
  }
};

exports.updateEnrollment = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const enrollment = await rehabilitationService.updateEnrollment(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Enrollment updated successfully.', data: enrollment });
  } catch (err) {
    next(err);
  }
};

// Counselling
exports.listCounselling = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { search, sessionType, status, page, limit } = req.query;
    const result = await rehabilitationService.listCounsellingSessions({
      prisonId,
      search,
      sessionType,
      status,
      page,
      limit
    });
    return res.json({ success: true, data: result.sessions, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.scheduleCounselling = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.session_date) {
      return res.status(400).json({ success: false, message: 'Inmate ID and Session Date are required.' });
    }
    const session = await rehabilitationService.scheduleCounsellingSession(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Counselling session scheduled successfully.', data: session });
  } catch (err) {
    next(err);
  }
};

exports.updateCounselling = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const session = await rehabilitationService.updateCounsellingSession(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Counselling session updated successfully.', data: session });
  } catch (err) {
    next(err);
  }
};

// Assessments
exports.listAssessments = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { search, category, status, page, limit } = req.query;
    const result = await rehabilitationService.listAssessments({
      prisonId,
      search,
      category,
      status,
      page,
      limit
    });
    return res.json({ success: true, data: result.assessments, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.createAssessment = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id || !req.body.behavioural_observations || !req.body.assessment_summary) {
      return res.status(400).json({ success: false, message: 'Inmate ID, Observations, and Summary are required.' });
    }
    const assessment = await rehabilitationService.createAssessment(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Behavioural assessment created successfully.', data: assessment });
  } catch (err) {
    next(err);
  }
};

exports.updateAssessment = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const assessment = await rehabilitationService.updateAssessment(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Behavioural assessment updated successfully.', data: assessment });
  } catch (err) {
    next(err);
  }
};

// Attendance
exports.recordAttendance = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.program_id || !req.body.inmate_id) {
      return res.status(400).json({ success: false, message: 'Program ID and Inmate ID are required.' });
    }
    const result = await rehabilitationService.recordAttendance(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
};

exports.listAttendance = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { programId, sessionDate, status, page, limit } = req.query;
    const result = await rehabilitationService.listAttendance({
      prisonId,
      programId,
      sessionDate,
      status,
      page,
      limit
    });
    return res.json({ success: true, data: result.attendance, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

// Progress Monitoring
exports.getProgress = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const overview = await rehabilitationService.getProgressOverview(req.params.inmateId, prisonId);
    return res.json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
};

// Reintegration
exports.listReintegration = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { search, status, page, limit } = req.query;
    const result = await rehabilitationService.listReintegrationPlans({
      prisonId,
      search,
      status,
      page,
      limit
    });
    return res.json({ success: true, data: result.plans, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

exports.createReintegration = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    if (!req.body.inmate_id) {
      return res.status(400).json({ success: false, message: 'Inmate ID is required.' });
    }
    const plan = await rehabilitationService.createReintegrationPlan(req.body, staffId, prisonId);
    return res.status(201).json({ success: true, message: 'Reintegration plan created successfully.', data: plan });
  } catch (err) {
    next(err);
  }
};

exports.updateReintegration = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const plan = await rehabilitationService.updateReintegrationPlan(req.params.id, req.body, staffId, prisonId);
    return res.json({ success: true, message: 'Reintegration plan updated successfully.', data: plan });
  } catch (err) {
    next(err);
  }
};

// Reports
exports.getReports = async (req, res, next) => {
  try {
    const { prisonId } = await getStaffContext(req);
    const { reportType, startDate, endDate } = req.query;
    const reports = await rehabilitationService.getRehabilitationReports({
      prisonId,
      reportType,
      startDate,
      endDate
    });
    return res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
};

// Notifications
exports.getNotifications = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    const result = await rehabilitationService.getNotifications(staffId, prisonId);
    return res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    const { staffId } = await getStaffContext(req);
    await rehabilitationService.markNotificationRead(req.params.id, staffId);
    return res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
};

exports.markAllNotificationsRead = async (req, res, next) => {
  try {
    const { staffId, prisonId } = await getStaffContext(req);
    await rehabilitationService.markAllNotificationsRead(staffId, prisonId);
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
};
