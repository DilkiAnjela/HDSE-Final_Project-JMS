const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireAdmin } = require('../middleware/authorize');
const { validateBody, validateParams } = require('../middleware/validate');
const { createStaffSchema, updateStaffSchema } = require('../validators/staffValidator');
const { idParamSchema } = require('../validators/commonValidator');

// All staff registration, viewing, editing, and deactivation actions require SYSTEM_ADMIN
router.use(isAuthenticated, requireAdmin);

router.get('/', staffController.getStaffList);
router.post('/', validateBody(createStaffSchema), staffController.createStaff);
router.get('/:id', validateParams(idParamSchema), staffController.getStaffById);
router.put('/:id', validateParams(idParamSchema), validateBody(updateStaffSchema), staffController.updateStaff);
router.patch('/:id/deactivate', validateParams(idParamSchema), staffController.deactivateStaff);

module.exports = router;
