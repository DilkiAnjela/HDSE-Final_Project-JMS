const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireAdmin } = require('../middleware/authorize');

router.use(isAuthenticated);

router.get('/admin/summary', requireAdmin, dashboardController.getAdminSummary);
router.get('/admin/audit-logs', requireAdmin, dashboardController.getAdminAuditLogs);
router.get('/admin/security', requireAdmin, dashboardController.getSecurityMonitoring);

module.exports = router;
