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
  updateUserStatusSchema,
  unlockAccountSchema,
  updateUserAccountSchema
} = require('../validators/userAccountValidator');

// Strict enforcement: ONLY SYSTEM_ADMIN can create, modify, activate, suspend, deactivate, or inspect user accounts
router.use(isAuthenticated, requireAdmin);

router.get('/eligible-staff', userAccountController.listEligibleStaff);
router.post('/', validateBody(createUserAccountSchema), userAccountController.createAccount);
router.get('/', userAccountController.listAccounts);
router.get('/:id', validateParams(idParamSchema), userAccountController.getAccountById);
router.put('/:id', validateParams(idParamSchema), validateBody(updateUserAccountSchema), userAccountController.updateAccount);
router.patch('/:id', validateParams(idParamSchema), validateBody(updateUserAccountSchema), userAccountController.updateAccount);
router.patch('/:id/role', validateParams(idParamSchema), validateBody(updateUserRoleSchema), userAccountController.updateRole);
router.patch('/:id/status', validateParams(idParamSchema), validateBody(updateUserStatusSchema), userAccountController.updateStatus);
router.post('/:id/unlock', validateParams(idParamSchema), validateBody(unlockAccountSchema), userAccountController.unlockAccount);
router.post('/:id/resend-activation', validateParams(idParamSchema), userAccountController.resendActivation);
router.post('/:id/reset-mfa', validateParams(idParamSchema), userAccountController.resetMfa);
router.post('/:id/initiate-password-reset', validateParams(idParamSchema), userAccountController.initiatePasswordReset);

module.exports = router;
