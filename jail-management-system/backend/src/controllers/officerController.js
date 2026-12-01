const fs = require('fs');
const officerService = require('../services/officerService');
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
    const authUser = req.session.authenticatedUser;
    const visitors = await officerService.listVisitors(authUser.staffId);
    return res.status(200).json({ success: true, data: visitors });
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

    const result = await officerService.registerVisitor({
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
    const incidents = await officerService.listIncidents(authUser.staffId);
    return res.status(200).json({ success: true, data: incidents });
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
      message: 'Security incident logged and escalated.',
      data: result
    });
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
    const transfers = await officerService.listTransfers(authUser.staffId);
    return res.status(200).json({ success: true, data: transfers });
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

    const result = await officerService.requestTransfer({
      transferData: req.body,
      staffUser: authUser,
      ipAddress,
      userAgent
    });

    return res.status(201).json({
      success: true,
      message: 'Inter-prison transfer request submitted for review.',
      data: result
    });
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
  registerVisitor,
  getIncidents,
  createIncident,
  getTransfers,
  requestTransfer,
  getTasks,
  updateTaskStatus,
  getNotifications,
  markNotificationRead,
  getOfficerProfile,
  getRehabilitation,
  getReports
};
