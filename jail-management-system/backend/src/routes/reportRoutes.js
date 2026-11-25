'use strict';

const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/authenticate');
const reportController = require('../controllers/reportController');

// All report routes require authentication
router.use(isAuthenticated);

// Report type catalog
router.get('/types', reportController.getReportTypes);

// Generate a new report
router.post('/generate', reportController.generateReport);

// Report history (list)
router.get('/', reportController.getReportHistory);

// Single report details
router.get('/:reportId', reportController.getReportById);

// Download endpoints
router.get('/:reportId/download/pdf', reportController.downloadPdf);
router.get('/:reportId/download/excel', reportController.downloadExcel);

// Print endpoint (inline PDF)
router.get('/:reportId/print', reportController.printReport);

module.exports = router;
