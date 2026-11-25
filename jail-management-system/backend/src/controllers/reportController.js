'use strict';

const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { successResponse } = require('../utils/responseUtils');
const { logAuditEvent } = require('../services/auditService');
const reportService = require('../services/reportService');
const path = require('path');
const fs = require('fs');

/**
 * GET /api/reports/types
 * Returns the report catalog filtered by the authenticated user's role.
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
 * POST /api/reports/generate
 * Generates a report (PDF, XLSX, or CSV) and returns metadata + preview data.
 */
const generateReport = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportType, dateFrom, dateTo, fileType } = req.body;

  if (!reportType) {
    throw AppError.badRequest('Report type is required.');
  }

  const validFileTypes = ['PDF', 'XLSX', 'CSV'];
  const normalizedFileType = (fileType || 'PDF').toUpperCase();
  if (!validFileTypes.includes(normalizedFileType)) {
    throw AppError.badRequest('Invalid file type. Must be PDF, XLSX, or CSV.');
  }

  // Validate date format if provided
  if (dateFrom && isNaN(Date.parse(dateFrom))) {
    throw AppError.badRequest('Invalid date format for dateFrom.');
  }
  if (dateTo && isNaN(Date.parse(dateTo))) {
    throw AppError.badRequest('Invalid date format for dateTo.');
  }

  const result = await reportService.generateReport({
    reportType,
    dateFrom: dateFrom || null,
    dateTo: dateTo || null,
    fileType: normalizedFileType,
    authUser: user,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  return successResponse(res, 'Report generated successfully.', result, 201);
});

/**
 * GET /api/reports
 * Lists the report history for the authenticated user's role.
 */
const getReportHistory = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { page, limit, reportType, status } = req.query;

  // Resolve prison scope
  let prisonId = null;
  if (user.role !== 'SYSTEM_ADMIN' && user.staffId) {
    const pool = require('../config/database');
    const [rows] = await pool.query('SELECT prison_id FROM staff WHERE staff_id = ?', [user.staffId]);
    prisonId = rows.length ? rows[0].prison_id : null;
  }

  const result = await reportService.listReports({
    role: user.role,
    prisonId,
    userId: user.userId,
    page: page || 1,
    limit: limit || 15,
    reportType: reportType || null,
    status: status || null
  });

  return successResponse(res, 'Report history retrieved successfully.', result);
});

/**
 * GET /api/reports/:reportId
 * Returns full metadata for a single report.
 */
const getReportById = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  if (!reportId || isNaN(reportId)) {
    throw AppError.badRequest('Valid report ID is required.');
  }

  const report = await reportService.getReportById(Number(reportId), user);
  if (!report) {
    throw AppError.notFound('Report not found or access denied.');
  }

  return successResponse(res, 'Report retrieved successfully.', report);
});

/**
 * GET /api/reports/:reportId/download/pdf
 * Streams the PDF file to the client.
 */
const downloadPdf = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  const report = await reportService.getReportById(Number(reportId), user);
  if (!report) throw AppError.notFound('Report not found or access denied.');
  if (report.status !== 'COMPLETED') throw AppError.badRequest('Report is not ready for download.');
  if (!report.file_name) throw AppError.notFound('Report file not available.');

  const filePath = reportService.getReportFilePath(report.file_name);

  await logAuditEvent({
    userId: user.userId,
    actionType: 'REPORT_DOWNLOAD_PDF',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    details: { reportId: report.report_id, reportType: report.report_type }
  });

  const displayName = `${report.report_type}_${report.report_id}.pdf`;
  res.setHeader('Content-Disposition', `attachment; filename="${displayName}"`);
  res.setHeader('Content-Type', 'application/pdf');
  fs.createReadStream(filePath).pipe(res);
});

/**
 * GET /api/reports/:reportId/download/excel
 * Streams the XLSX file to the client.
 */
const downloadExcel = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  const report = await reportService.getReportById(Number(reportId), user);
  if (!report) throw AppError.notFound('Report not found or access denied.');
  if (report.status !== 'COMPLETED') throw AppError.badRequest('Report is not ready for download.');
  if (!report.file_name) throw AppError.notFound('Report file not available.');

  const filePath = reportService.getReportFilePath(report.file_name);

  await logAuditEvent({
    userId: user.userId,
    actionType: 'REPORT_DOWNLOAD_EXCEL',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    details: { reportId: report.report_id, reportType: report.report_type }
  });

  const displayName = `${report.report_type}_${report.report_id}.xlsx`;
  res.setHeader('Content-Disposition', `attachment; filename="${displayName}"`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  fs.createReadStream(filePath).pipe(res);
});

/**
 * GET /api/reports/:reportId/print
 * Serves PDF inline for browser print dialog.
 */
const printReport = asyncHandler(async (req, res) => {
  const user = req.session.authenticatedUser;
  const { reportId } = req.params;

  const report = await reportService.getReportById(Number(reportId), user);
  if (!report) throw AppError.notFound('Report not found or access denied.');
  if (report.status !== 'COMPLETED') throw AppError.badRequest('Report is not ready for printing.');
  if (!report.file_name) throw AppError.notFound('Report file not available.');

  // For print, we need a PDF file - use the existing one if it's PDF
  const filePath = reportService.getReportFilePath(report.file_name);

  await logAuditEvent({
    userId: user.userId,
    actionType: 'REPORT_PRINT',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    details: { reportId: report.report_id, reportType: report.report_type }
  });

  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Content-Type', 'application/pdf');
  fs.createReadStream(filePath).pipe(res);
});

module.exports = {
  getReportTypes,
  generateReport,
  getReportHistory,
  getReportById,
  downloadPdf,
  downloadExcel,
  printReport
};
