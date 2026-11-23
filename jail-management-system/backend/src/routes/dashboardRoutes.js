const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireAdmin } = require('../middleware/authorize');

router.use(isAuthenticated);

router.get('/admin/summary', requireAdmin, dashboardController.getAdminSummary);

module.exports = router;
