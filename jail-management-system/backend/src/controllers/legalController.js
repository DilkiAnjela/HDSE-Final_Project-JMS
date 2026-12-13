const legalService = require('../services/legalService');
const pool = require('../config/database');
const fs = require('fs');

function getAuthUser(req) {
  return req.session?.authenticatedUser || req.user || {};
}

/**
 * GET /api/legal/statistics
 */
async function getStatistics(req, res, next) {
  try {
    const stats = await legalService.getStatistics(getAuthUser(req));
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/overview
 */
async function getOverview(req, res, next) {
  try {
    const overview = await legalService.getOverview(getAuthUser(req));
    res.json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/cases
 */
async function getCases(req, res, next) {
  try {
    const result = await legalService.listCases({
      search: req.query.search,
      status: req.query.status,
      court: req.query.court,
      priority: req.query.priority,
      caseType: req.query.case_type,
      inmateId: req.query.inmate_id,
      page: req.query.page,
      limit: req.query.limit,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/cases/:id
 */
async function getCaseById(req, res, next) {
  try {
    const caseItem = await legalService.getCaseById(req.params.id, getAuthUser(req));
    if (!caseItem) {
      return res.status(404).json({ success: false, error: 'Legal case not found' });
    }
    res.json({ success: true, data: caseItem });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/legal/cases
 */
async function createCase(req, res, next) {
  try {
    const { inmate_id, case_number, court_name, offence } = req.body;
    if (!inmate_id || !case_number || !court_name || !offence) {
      return res.status(400).json({
        success: false,
        error: 'Inmate ID, Case Number, Court Name, and Offence are mandatory fields.'
      });
    }

    const created = await legalService.registerCase({
      caseData: req.body,
      authUser: getAuthUser(req),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      data: created,
      message: 'Legal case successfully registered in correctional legal registry.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/legal/cases/:id
 */
async function updateCase(req, res, next) {
  try {
    const updated = await legalService.updateCase(req.params.id, {
      updateData: req.body,
      authUser: getAuthUser(req),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    res.json({ success: true, data: updated, message: 'Case records updated successfully.' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/hearings
 */
async function getHearings(req, res, next) {
  try {
    const result = await legalService.listHearings({
      date: req.query.date,
      status: req.query.status,
      type: req.query.type,
      scope: req.query.scope,
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/hearings/:id
 */
async function getHearingById(req, res, next) {
  try {
    const hearing = await legalService.getHearingById(req.params.id, getAuthUser(req));
    if (!hearing) {
      return res.status(404).json({ success: false, error: 'Court hearing not found' });
    }
    res.json({ success: true, data: hearing });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/legal/hearings
 */
async function scheduleHearing(req, res, next) {
  try {
    const { case_id, hearing_date, hearing_time, court_name, hearing_type } = req.body;
    if (!case_id || !hearing_date || !court_name) {
      return res.status(400).json({
        success: false,
        error: 'Case ID, Hearing Date, and Court Name are required.'
      });
    }

    const scheduled = await legalService.scheduleHearing({
      hearingData: req.body,
      authUser: getAuthUser(req),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      data: scheduled,
      message: 'Court hearing scheduled and production directives generated.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/legal/hearings/:id
 */
async function updateHearing(req, res, next) {
  try {
    const updated = await legalService.updateHearing(req.params.id, {
      updateData: req.body,
      authUser: getAuthUser(req),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    res.json({ success: true, data: updated, message: 'Hearing outcome and proceedings recorded.' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/documents
 */
async function getDocuments(req, res, next) {
  try {
    const result = await legalService.listDocuments({
      type: req.query.type,
      status: req.query.status,
      search: req.query.search,
      inmateId: req.query.inmate_id,
      caseId: req.query.case_id,
      page: req.query.page,
      limit: req.query.limit,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/legal/documents
 */
async function uploadDocument(req, res, next) {
  try {
    const { inmate_id, title, document_type } = req.body;
    if (!inmate_id || !title || !document_type) {
      return res.status(400).json({
        success: false,
        error: 'Inmate ID, Document Title, and Document Type are required.'
      });
    }

    const doc = await legalService.registerDocument({
      docData: req.body,
      file: req.file,
      authUser: getAuthUser(req),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      data: doc,
      message: 'Legal document registered and archived under privileged repository.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/legal/documents/:id/status
 */
async function updateDocumentStatus(req, res, next) {
  try {
    const { verification_status, remarks } = req.body;
    if (!verification_status) {
      return res.status(400).json({ success: false, error: 'Verification status is required.' });
    }

    const updated = await legalService.updateDocumentStatus(req.params.id, {
      verification_status,
      remarks,
      authUser: getAuthUser(req),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ success: true, data: updated, message: 'Document verification status updated.' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/documents/:id/download
 * Secure download requiring authenticated Legal Officer session
 */
async function downloadDocument(req, res, next) {
  try {
    const { doc, safeAbsPath } = await legalService.getAuthorizedDocumentForDownload(
      req.params.id,
      getAuthUser(req)
    );
    const isPreview = req.query.mode === 'preview';
    const rawName = (doc.original_name || doc.file_name || `${doc.document_reference}.pdf`)
      .replace(/["\r\n]/g, '_');
    const dispositionType = isPreview ? 'inline' : 'attachment';

    if (safeAbsPath && fs.existsSync(safeAbsPath)) {
      res.setHeader('Content-Type', doc.mime_type || 'application/pdf');
      res.setHeader('Content-Disposition', `${dispositionType}; filename="${rawName}"`);
      return res.sendFile(safeAbsPath);
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `${dispositionType}; filename="${doc.document_reference}.txt"`);
    res.send(
      `DEPARTMENT OF PRISONS - SRI LANKA\nLEGAL DOCUMENT CERTIFICATE\n\nReference: ${doc.document_reference}\nTitle: ${doc.title}\nType: ${doc.document_type}\nInmate: ${doc.inmate_name} (${doc.inmate_number})\nRelated Case: ${doc.case_number || 'General Legal Record'}\nStatus: ${doc.verification_status}\nUploaded: ${doc.created_at}\nRemarks: ${doc.remarks || 'None'}\n\n[Certified Judicial Document Record - No binary attachment uploaded]`
    );
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/representations
 */
async function getRepresentations(req, res, next) {
  try {
    const result = await legalService.listRepresentations({
      search: req.query.search,
      status: req.query.status,
      type: req.query.type,
      inmateId: req.query.inmate_id,
      page: req.query.page,
      limit: req.query.limit,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/legal/representations
 */
async function assignRepresentation(req, res, next) {
  try {
    const { inmate_id, representative_name, representation_type } = req.body;
    if (!inmate_id || !representative_name) {
      return res.status(400).json({
        success: false,
        error: 'Inmate ID and Representative Name are required.'
      });
    }

    const created = await legalService.assignRepresentation({
      repData: req.body,
      authUser: getAuthUser(req),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      data: created,
      message: 'Legal representation record established.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/sentences
 */
async function getSentences(req, res, next) {
  try {
    const result = await legalService.getSentenceRecords({
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/tasks
 */
async function getTasks(req, res, next) {
  try {
    const tasks = await legalService.getTasks(getAuthUser(req));
    res.json({ success: true, data: tasks });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/legal/tasks/:id
 */
async function updateTask(req, res, next) {
  try {
    const { status } = req.body;
    const task = await legalService.updateTask(req.params.id, status, getAuthUser(req));
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/notifications
 */
async function getNotifications(req, res, next) {
  try {
    const notifications = await legalService.getNotifications(getAuthUser(req));
    res.json({ success: true, data: notifications });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/legal/notifications/:id/read
 */
async function markNotificationRead(req, res, next) {
  try {
    await legalService.markNotificationRead(req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/profile
 */
async function getProfile(req, res, next) {
  try {
    const authUser = getAuthUser(req);
    const [staffRows] = await pool.query(
      `SELECT 
        s.staff_id, s.staff_number, s.full_name, s.NIC, s.gender, s.date_of_birth,
        s.designation, s.department, s.phone, s.email, s.date_joined, s.status AS employment_status,
        s.prison_id, p.prison_name, p.prison_code, p.district AS prison_district,
        u.user_id, u.username, u.role, u.account_status, u.two_factor_enabled, u.last_login
       FROM staff s
       JOIN useraccount u ON s.staff_id = u.staff_id
       LEFT JOIN prison p ON s.prison_id = p.prison_id
       WHERE u.user_id = ?`,
      [authUser.userId]
    );

    if (staffRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Legal officer profile not found' });
    }

    res.json({ success: true, data: staffRows[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/reports
 */
async function getReports(req, res, next) {
  try {
    const report = await legalService.generateReport({
      reportType: req.query.type,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/prisoners
 */
async function getPrisonerLegalRecords(req, res, next) {
  try {
    const result = await legalService.getPrisonerLegalRecords({
      search: req.query.search,
      legalStatus: req.query.legal_status,
      page: req.query.page,
      limit: req.query.limit,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/prisoners/:id
 */
async function getPrisonerLegalDetail(req, res, next) {
  try {
    const detail = await legalService.getPrisonerLegalDetail(req.params.id, getAuthUser(req));
    res.json({ success: true, data: detail });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/legal/updates
 */
async function getCaseUpdates(req, res, next) {
  try {
    const events = await legalService.getCaseUpdates({
      page: req.query.page,
      limit: req.query.limit,
      authUser: getAuthUser(req)
    });
    res.json({ success: true, data: events });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStatistics,
  getOverview,
  getCases,
  getCaseById,
  createCase,
  updateCase,
  getHearings,
  getHearingById,
  scheduleHearing,
  updateHearing,
  getDocuments,
  uploadDocument,
  updateDocumentStatus,
  downloadDocument,
  getRepresentations,
  assignRepresentation,
  getSentences,
  getTasks,
  updateTask,
  getNotifications,
  markNotificationRead,
  getProfile,
  getReports,
  getPrisonerLegalRecords,
  getPrisonerLegalDetail,
  getCaseUpdates
};
