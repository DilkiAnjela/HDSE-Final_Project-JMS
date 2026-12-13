'use strict';

const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authenticate');
const { validateParams, validateBody, validateQuery } = require('../middleware/validate');
const {
  reportIdParamSchema,
  generateReportSchema,
  reportHistoryQuerySchema,
  reportInmatesQuerySchema
} = require('../validators/reportValidator');
const reportController = require('../controllers/reportController');

// All report routes require authenticated session
router.use(isAuthenticated);

// Report type catalog (role-scoped)
router.get('/types', reportController.getReportTypes);

// Authorized inmate list for inmate-specific reports
router.get('/inmates', validateQuery(reportInmatesQuerySchema), reportController.getReportInmates);

// Generate a new report
router.post('/generate', validateBody(generateReportSchema), reportController.generateReport);

// Report history (list with search, date range, type, status, generatedBy filters)
router.get('/', validateQuery(reportHistoryQuerySchema), reportController.getReportHistory);

// Single report snapshot & metadata
router.get('/:reportId', validateParams(reportIdParamSchema), reportController.getReportById);

// Download & export endpoints (stream original or build from historical snapshot)
router.get('/:reportId/download', validateParams(reportIdParamSchema), reportController.downloadReport);
router.get('/:reportId/download/pdf', validateParams(reportIdParamSchema), reportController.downloadPdf);
router.get('/:reportId/download/excel', validateParams(reportIdParamSchema), reportController.downloadExcel);

// Print endpoint (inline PDF)
router.get('/:reportId/print', validateParams(reportIdParamSchema), reportController.printReport);

module.exports = router;
