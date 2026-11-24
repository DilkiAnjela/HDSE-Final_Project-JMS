const express = require('express');
const router = express.Router();
const userAccountController = require('../controllers/userAccountController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireAdmin } = require('../middleware/authorize');
const { validateBody, validateParams } = require('../middleware/validate');
const { idParamSchema } = require('../validators/commonValidator');
const {
  createUserAccountSchema,
  updateUserRoleSchema,
  updateUserStatusSchema
} = require('../validators/userAccountValidator');

// All account management routes require administrator authorization
router.use(isAuthenticated, requireAdmin);

router.post('/', validateBody(createUserAccountSchema), userAccountController.createAccount);
router.get('/', userAccountController.listAccounts);
router.get('/:id', validateParams(idParamSchema), userAccountController.getAccountById);
router.patch('/:id/role', validateParams(idParamSchema), validateBody(updateUserRoleSchema), userAccountController.updateRole);
router.patch('/:id/status', validateParams(idParamSchema), validateBody(updateUserStatusSchema), userAccountController.updateStatus);
router.post('/:id/resend-activation', validateParams(idParamSchema), userAccountController.resendActivation);
router.post('/:id/reset-mfa', validateParams(idParamSchema), userAccountController.resetMfa);

module.exports = router;
