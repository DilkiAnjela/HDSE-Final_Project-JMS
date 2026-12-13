const fs = require('fs');
const officerService = require('../services/officerService');
const visitorVisitService = require('../services/visitorVisitService');
const transferService = require('../services/transferService');
const pool = require('../config/database');

/**
 * GET /api/officer/statistics
 */
async function getStatistics(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const stats = await officerService.getOfficerStatistics(authUser.staffId);
    return res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/overview
 */
async function getOverview(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const overview = await officerService.getOfficerOverview(authUser.staffId);
    return res.status(200).json({
      success: true,
      data: {
        ...overview,
        officer: {
          fullName: authUser.fullName,
          staffNumber: authUser.staffNumber,
          role: authUser.role,
          username: authUser.username
        }
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/prisoners
 */
async function getPrisoners(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { search, status, category, block, page, limit } = req.query;

    const result = await officerService.listPrisoners({
      staffId: authUser.staffId,
      search,
      status,
      category,
      block,
      page,
      limit
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/prisoners/:id
 */
async function getPrisonerById(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { id } = req.params;

    const inmate = await officerService.getPrisonerById(id, authUser.staffId);
    if (!inmate) {
      return res.status(404).json({ success: false, error: 'Prisoner record not found' });
    }

    return res.status(200).json({ success: true, data: inmate });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/officer/prisoners
 */
async function registerPrisoner(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    // Construct photo relative path strictly from server-validated uploaded file
    const photoPath = req.file ? `/uploads/inmates/${req.file.filename}` : null;
    const prisonerData = {
      ...req.body,
      photo: photoPath
    };

    const result = await officerService.registerPrisoner({
      prisonerData,
      staffUser: authUser,
      ipAddress,
      userAgent
    });

    return res.status(201).json({
      success: true,
      message: 'New prisoner admission registered successfully.',
      data: result
    });
  } catch (error) {
    // If registration fails and a file was written to disk, clean it up safely
    if (req.file && req.file.path) {
      try {
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      } catch (unlinkErr) {
        console.error('Failed to cleanup uploaded inmate photo after registration failure:', unlinkErr.message);
      }
    }
    next(error);
  }
}

/**
 * GET /api/officer/cells
 */
async function getCells(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const cells = await officerService.listCells(authUser.staffId, req.query.prison_id);
    return res.status(200).json({ success: true, data: cells });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/cells/:id
 */
async function getCellById(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const cell = await officerService.getCellById(req.params.id, authUser.staffId);
    if (!cell) {
      return res.status(404).json({ success: false, error: 'Cell record not found.' });
    }
    return res.status(200).json({ success: true, data: cell });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/officer/cells
 */
async function createCell(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const result = await officerService.createCell({
      cellData: req.body,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(201).json({
      success: true,
      message: 'New cell registered successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT / PATCH /api/officer/cells/:id
 */
async function updateCell(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const result = await officerService.updateCell({
      cellId: req.params.id,
      cellData: req.body,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: 'Cell details updated successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/roll-call
 */
async function getRollCall(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { date, shift } = req.query;

    const rollCall = await officerService.getDailyRollCall({
      staffId: authUser.staffId,
      date,
      shift
    });

    return res.status(200).json({ success: true, data: rollCall });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/officer/roll-call
 */
async function saveRollCall(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await officerService.saveDailyRollCall({
      rollCallData: req.body,
      staffUser: authUser,
      ipAddress,
      userAgent
    });

    return res.status(200).json({
      success: true,
      message: 'Daily roll call muster saved successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/visitors
 */
async function getVisitors(req, res, next) {
  try {
    const q = req.validatedQuery || req.query || {};
    const visitors = await visitorVisitService.listVisitors({
      search: q.search,
      status: q.status,
      verificationStatus: q.verification_status,
      identificationType: q.identification_type
    });
    return res.status(200).json({ success: true, data: visitors });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/visitors/:id
 */
async function getVisitorById(req, res, next) {
  try {
    const visitor = await visitorVisitService.getVisitorById(req.params.id);
    return res.status(200).json({ success: true, data: visitor });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/officer/visitors
 */
async function registerVisitor(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    if (req.body.inmate_id) {
      const result = await visitorVisitService.registerVisitorLegacyCombined({
        visitData: req.body,
        staffUser: authUser,
        ipAddress,
        userAgent
      });
      return res.status(201).json({
        success: true,
        message: 'Visitor pass issued and visit logged successfully.',
        data: result
      });
    }

    const visitor = await visitorVisitService.createVisitor({
      visitorData: req.body,
      staffUser: authUser,
      ipAddress,
      userAgent
    });

    return res.status(201).json({
      success: true,
      message: 'Visitor registered successfully.',
      data: visitor
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/officer/visitors/:id
 */
async function updateVisitor(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visitor = await visitorVisitService.updateVisitor({
      visitorId: req.params.id,
      updateData: req.body,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: 'Visitor details updated successfully.',
      data: visitor
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/officer/visitors/:id/status
 */
async function updateVisitorStatus(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visitor = await visitorVisitService.updateVisitorStatus({
      visitorId: req.params.id,
      status: req.body.status,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: `Visitor status updated to ${visitor.status}.`,
      data: visitor
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/officer/visitors/:id/verification
 */
async function updateVisitorVerification(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visitor = await visitorVisitService.updateVisitorVerification({
      visitorId: req.params.id,
      verificationStatus: req.body.verification_status,
      documentInspected: req.body.document_inspected,
      detailsMatched: req.body.details_matched,
      documentExpiryDate: req.body.document_expiry_date,
      remarks: req.body.remarks,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: `Visitor verification updated to ${visitor.verification_status}.`,
      data: visitor
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/visitors/:id/visits
 */
async function getVisitorVisits(req, res, next) {
  try {
    const visits = await visitorVisitService.getVisitorVisitHistory(req.params.id);
    return res.status(200).json({ success: true, data: visits });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/visits/lookups
 */
async function getVisitLookups(req, res, next) {
  try {
    const data = await visitorVisitService.getVisitFormLookups();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/visits
 */
async function getVisits(req, res, next) {
  try {
    const q = req.validatedQuery || req.query || {};
    const visits = await visitorVisitService.listVisits({
      search: q.search,
      visitDate: q.visit_date,
      prisonId: q.prison_id,
      inmateId: q.inmate_id,
      visitorId: q.visitor_id,
      visitStatus: q.visit_status,
      visitType: q.visit_type,
      verificationStatus: q.verification_status
    });
    return res.status(200).json({ success: true, data: visits });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/visits/:id
 */
async function getVisitById(req, res, next) {
  try {
    const visit = await visitorVisitService.getVisitById(req.params.id);
    return res.status(200).json({ success: true, data: visit });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/officer/visits
 */
async function createVisit(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visit = await visitorVisitService.createVisit({
      visitData: req.body,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(201).json({
      success: true,
      message: 'Visit booked and visitor pass generated successfully.',
      data: visit
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/officer/visits/:id
 */
async function updateVisit(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visit = await visitorVisitService.updateVisit({
      visitId: req.params.id,
      updateData: req.body,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: 'Visit details updated successfully.',
      data: visit
    });
  } catch (error) {
    next(error);
  }
}

async function approveVisit(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visit = await visitorVisitService.approveVisit({
      visitId: req.params.id,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({ success: true, message: 'Visit approved.', data: visit });
  } catch (error) {
    next(error);
  }
}

async function rejectVisit(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visit = await visitorVisitService.rejectVisit({
      visitId: req.params.id,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({ success: true, message: 'Visit rejected.', data: visit });
  } catch (error) {
    next(error);
  }
}

async function cancelVisit(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visit = await visitorVisitService.cancelVisit({
      visitId: req.params.id,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({ success: true, message: 'Visit cancelled.', data: visit });
  } catch (error) {
    next(error);
  }
}

async function checkInVisit(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visit = await visitorVisitService.checkInVisit({
      visitId: req.params.id,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({ success: true, message: 'Visitor checked in successfully.', data: visit });
  } catch (error) {
    next(error);
  }
}

async function checkOutVisit(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const visit = await visitorVisitService.checkOutVisit({
      visitId: req.params.id,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({ success: true, message: 'Visitor checked out successfully.', data: visit });
  } catch (error) {
    next(error);
  }
}

async function getVisitorPass(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const passData = await visitorVisitService.getOrIssueVisitorPass({
      visitId: req.params.id,
      issueIfMissing: req.method === 'POST',
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({ success: true, data: passData });
  } catch (error) {
    next(error);
  }
}

async function getInmateVisits(req, res, next) {
  try {
    const visits = await visitorVisitService.getInmateVisitHistory(req.params.id);
    return res.status(200).json({ success: true, data: visits });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/incidents
 */
async function getIncidents(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const q = req.query || {};
    const result = await officerService.listIncidents(authUser.staffId, {
      search: q.search,
      incidentType: q.incident_type,
      severity: q.severity,
      incidentStatus: q.incident_status,
      dateFrom: q.date_from,
      dateTo: q.date_to,
      page: q.page,
      limit: q.limit
    });
    return res.status(200).json({
      success: true,
      data: result.rows,
      pagination: result.pagination,
      statistics: result.statistics
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/incidents/:id
 */
async function getIncidentById(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const incident = await officerService.getIncidentById(req.params.id, authUser.staffId);
    return res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/officer/incidents
 */
async function createIncident(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await officerService.createIncident({
      incidentData: req.body,
      staffUser: authUser,
      ipAddress,
      userAgent
    });

    return res.status(201).json({
      success: true,
      message: 'Incident record saved successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/officer/incidents/:id
 */
async function updateIncident(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await officerService.updateIncident({
      incidentId: req.params.id,
      incidentData: req.body,
      staffUser: authUser,
      ipAddress,
      userAgent
    });

    return res.status(200).json({
      success: true,
      message: 'Incident record updated successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/transfers/lookups
 */
async function getTransferLookups(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const data = await transferService.getTransferLookups(authUser.staffId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/transfers/statistics
 */
async function getTransferStatistics(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const data = await transferService.getTransferStatistics(authUser.staffId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/transfers
 */
async function getTransfers(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const q = req.validatedQuery || req.query || {};
    const result = await transferService.listTransfers({
      staffId: authUser.staffId,
      direction: q.direction,
      search: q.search,
      transferStatus: q.transfer_status,
      priority: q.priority,
      fromPrisonId: q.from_prison_id,
      toPrisonId: q.destination || q.to_prison_id,
      requestDateFrom: q.request_date_from,
      requestDateTo: q.request_date_to,
      scheduledDateFrom: q.scheduled_date_from,
      scheduledDateTo: q.scheduled_date_to,
      page: q.page,
      limit: q.limit
    });
    return res.status(200).json({
      success: true,
      data: result.rows,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/transfers/:id
 */
async function getTransferById(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const transfer = await transferService.getTransferById(req.params.id, authUser.staffId);
    return res.status(200).json({ success: true, data: transfer });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/officer/transfers
 */
async function requestTransfer(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await transferService.requestTransfer({
      transferData: req.body,
      staffUser: authUser,
      ipAddress,
      userAgent
    });

    return res.status(201).json({
      success: true,
      message: `Transfer record ${result.transferReference} saved successfully.`,
      data: result
    });
  } catch (error) {
    next(error);
  }
}

async function updateTransfer(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];
    const updated = await transferService.updateTransfer({
      transferId: req.params.id,
      transferData: req.body,
      staffUser: authUser,
      ipAddress,
      userAgent
    });
    return res.status(200).json({
      success: true,
      message: `Transfer record ${updated.transfer_reference} updated successfully.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

async function approveOrRejectTransfer(req, res, next) {
  try {
    await transferService.rejectUnauthorizedApprovalAction();
  } catch (error) {
    next(error);
  }
}

async function scheduleTransfer(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const updated = await transferService.scheduleTransfer({
      transferId: req.params.id,
      scheduledDate: req.body.scheduled_date,
      remarks: req.body.remarks,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: `Transfer ${updated.transfer_reference} scheduled for ${updated.scheduled_date}.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

async function dispatchTransfer(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const updated = await transferService.dispatchTransfer({
      transferId: req.params.id,
      remarks: req.body.remarks,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: `Inmate dispatched; transfer ${updated.transfer_reference} is now IN_TRANSIT.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

async function completeTransfer(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const updated = await transferService.completeTransferArrival({
      transferId: req.params.id,
      remarks: req.body.remarks,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: `Arrival confirmed; transfer ${updated.transfer_reference} completed and inmate prison updated.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

async function cancelTransfer(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const updated = await transferService.cancelTransfer({
      transferId: req.params.id,
      remarks: req.body.remarks,
      staffUser: authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    return res.status(200).json({
      success: true,
      message: `Transfer ${updated.transfer_reference} cancelled.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

async function getInmateTransfers(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const transfers = await transferService.getInmateTransferHistory(req.params.id, authUser.staffId);
    return res.status(200).json({ success: true, data: transfers });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/tasks
 */
async function getTasks(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const tasks = await officerService.getOfficerTasks(authUser.staffId);
    return res.status(200).json({ success: true, data: tasks });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/officer/tasks/:id
 */
async function updateTaskStatus(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { id } = req.params;
    const { status } = req.body;

    const result = await officerService.updateTaskStatus(id, status, authUser.staffId);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/notifications
 */
async function getNotifications(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const notifs = await officerService.getOfficerNotifications(authUser.staffId);
    return res.status(200).json({ success: true, data: notifs });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/officer/notifications/:id/read
 */
async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    const result = await officerService.markNotificationAsRead(id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/profile
 */
async function getOfficerProfile(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;

    const [rows] = await pool.query(
      `SELECT 
        s.staff_id, s.staff_number, s.full_name, s.NIC, s.date_of_birth, s.gender,
        s.designation, s.department, s.phone, s.email, s.date_joined, s.status AS employment_status,
        u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled, u.last_login,
        p.prison_name, p.prison_code, p.district AS prison_district
       FROM useraccount u
       JOIN staff s ON u.staff_id = s.staff_id
       LEFT JOIN prison p ON s.prison_id = p.prison_id
       WHERE u.user_id = ?`,
      [authUser.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Officer profile not found' });
    }

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/rehabilitation
 */
async function getRehabilitation(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const data = await officerService.getRehabilitationOverview(authUser.staffId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/officer/reports
 */
async function getReports(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { reportType = 'ROLL_CALL_SUMMARY', startDate, endDate } = req.query;
    const data = await officerService.generateOfficerReport({
      reportType,
      staffId: authUser.staffId,
      startDate,
      endDate
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getStatistics,
  getOverview,
  getPrisoners,
  getPrisonerById,
  registerPrisoner,
  getCells,
  getCellById,
  createCell,
  updateCell,
  getRollCall,
  saveRollCall,
  getVisitors,
  getVisitorById,
  registerVisitor,
  updateVisitor,
  updateVisitorStatus,
  updateVisitorVerification,
  getVisitorVisits,
  getVisitLookups,
  getVisits,
  getVisitById,
  createVisit,
  updateVisit,
  approveVisit,
  rejectVisit,
  cancelVisit,
  checkInVisit,
  checkOutVisit,
  getVisitorPass,
  getInmateVisits,
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  getTransfers,
  getTransferLookups,
  getTransferStatistics,
  getTransferById,
  requestTransfer,
  updateTransfer,
  approveOrRejectTransfer,
  scheduleTransfer,
  dispatchTransfer,
  completeTransfer,
  cancelTransfer,
  getInmateTransfers,
  getTasks,
  updateTaskStatus,
  getNotifications,
  markNotificationRead,
  getOfficerProfile,
  getRehabilitation,
  getReports
};
