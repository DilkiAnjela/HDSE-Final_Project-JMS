'use strict';

const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { successResponse } = require('../utils/responseUtils');
const { logAuditEvent } = require('../services/auditService');
const reportService = require('../services/reportService');
const fs = require('fs');

function sendReportAsset(res, asset, inline = false) {
  const disposition = inline ? 'inline' : 'attachment';
  res.setHeader('Content-Disposition', `${disposition}; filename="${asset.fileName}"`);
  res.setHeader('Content-Type', asset.contentType);

  if (asset.buffer) {
    return res.send(asset.buffer);
  }
  return fs.createReadStream(asset.filePath).pipe(res);
}

/**
 * GET /api/reports/types
 */
const getReportTypes = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const catalog = reportService.getReportTypesForRole(user.role);

  if (!catalog) {
    throw AppError.forbidden('Your role does not have report generation privileges.');
  }

  return successResponse(res, 'Report types retrieved successfully.', catalog);
});

/**
 * GET /api/reports/inmates
 */
const getReportInmates = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const catalog = reportService.getReportTypesForRole(user.role);
  if (!catalog) {
    throw AppError.forbidden('Your role does not have report generation privileges.');
  }

  const { search = '', prisonId = null, limit = 200 } = req.query;
  const inmates = await reportService.getInmatesForReport(user, { search, prisonId: prisonId || null, limit });
  return successResponse(res, 'Report inmates retrieved successfully.', { inmates });
});

/**
 * POST /api/reports/generate
 */
const generateReport = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const {
    reportType,
    dateFrom,
    dateTo,
    prisonId,
    inmateId,
    medicalRecordId,
    bloodGroup,
    medicalCondition,
    programId,
    enrollmentId,
    programType,
    enrollmentStatus,
    completionStatus,
    subType,
    fileType
  } = req.body;

  const result = await reportService.generateReport({
    reportType,
    dateFrom: dateFrom || null,
    dateTo: dateTo || null,
    prisonId: prisonId || null,
    inmateId: inmateId || null,
    medicalRecordId: medicalRecordId || null,
    bloodGroup: bloodGroup || null,
    medicalCondition: medicalCondition || null,
    programId: programId || null,
    enrollmentId: enrollmentId || null,
    programType: programType || null,
    enrollmentStatus: enrollmentStatus || null,
    completionStatus: completionStatus || null,
    subType: subType || null,
    fileType: (fileType || 'PDF').toUpperCase(),
    authUser: user,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  return successResponse(res, 'Report generated successfully.', result, 201);
});

/**
 * GET /api/reports
 */
const getReportHistory = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { page, limit, search, reportType, status, dateFrom, dateTo, generatedBy } = req.query;

  let prisonId = null;
  if (user.role !== 'SYSTEM_ADMIN' && user.staffId) {
    const pool = require('../config/database');
    const [rows] = await pool.query('SELECT prison_id FROM staff WHERE staff_id = ?', [user.staffId]);
    prisonId = rows.length ? rows[0].prison_id : null;
  }

  const result = await reportService.listReports({
    role: user.role,
    prisonId,
    page: page || 1,
    limit: limit || 15,
    search: search || null,
    reportType: reportType || null,
    status: status || null,
    dateFrom: dateFrom || null,
    dateTo: dateTo || null,
    generatedBy: generatedBy || null
  });

  return successResponse(res, 'Report history retrieved successfully.', result);
});

/**
 * GET /api/reports/:reportId
 * Returns the stored historical report snapshot & metadata (never uses Number(reportId))
 */
const getReportById = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  const report = await reportService.getReportViewData(reportId, user);
  if (!report) {
    throw AppError.notFound('Report not found or access denied.');
  }

  return successResponse(res, 'Report retrieved successfully.', report);
});

/**
 * GET /api/reports/:reportId/download?format=PDF|XLSX|CSV
 */
const downloadReport = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;
  const requestedFormat = req.query.format || null;

  const asset = await reportService.getReportDownloadAsset(reportId, requestedFormat, user);

  await logAuditEvent({
    userId: user.userId,
    actionType: `REPORT_DOWNLOAD_${requestedFormat ? String(requestedFormat).toUpperCase() : asset.report.file_type || 'PDF'}`,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    details: { reportId: asset.report.report_id, reportType: asset.report.report_type, fileName: asset.fileName }
  });

  return sendReportAsset(res, asset, false);
});

/**
 * GET /api/reports/:reportId/download/pdf
 */
const downloadPdf = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  const asset = await reportService.getReportDownloadAsset(reportId, 'PDF', user);

  await logAuditEvent({
    userId: user.userId,
    actionType: 'REPORT_DOWNLOAD_PDF',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    details: { reportId: asset.report.report_id, reportType: asset.report.report_type }
  });

  return sendReportAsset(res, asset, false);
});

/**
 * GET /api/reports/:reportId/download/excel
 */
const downloadExcel = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  const asset = await reportService.getReportDownloadAsset(reportId, 'XLSX', user);

  await logAuditEvent({
    userId: user.userId,
    actionType: 'REPORT_DOWNLOAD_EXCEL',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    details: { reportId: asset.report.report_id, reportType: asset.report.report_type }
  });

  return sendReportAsset(res, asset, false);
});

/**
 * GET /api/reports/:reportId/print
 */
const printReport = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  const asset = await reportService.getReportDownloadAsset(reportId, 'PDF', user);

  await logAuditEvent({
    userId: user.userId,
    actionType: 'REPORT_PRINT',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    details: { reportId: asset.report.report_id, reportType: asset.report.report_type }
  });

  return sendReportAsset(res, asset, true);
});

module.exports = {
  getReportTypes,
  getReportInmates,
  generateReport,
  getReportHistory,
  getReportById,
  downloadReport,
  downloadPdf,
  downloadExcel,
  printReport
};
