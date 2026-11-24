const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireAdmin } = require('../middleware/authorize');
const { validateBody, validateParams } = require('../middleware/validate');
const { createStaffSchema, updateStaffSchema } = require('../validators/staffValidator');
const { idParamSchema } = require('../validators/commonValidator');

// All staff management routes require administrator authorization
router.use(isAuthenticated, requireAdmin);

router.post('/', validateBody(createStaffSchema), staffController.createStaff);
router.get('/', staffController.getStaffList);
router.get('/:id', validateParams(idParamSchema), staffController.getStaffById);
router.put('/:id', validateParams(idParamSchema), validateBody(updateStaffSchema), staffController.updateStaff);

module.exports = router;
