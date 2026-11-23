const express = require('express');
const router = express.Router();
const userAccountController = require('../controllers/userAccountController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireAdmin } = require('../middleware/authorize');
const { validateBody } = require('../middleware/validate');
const {
  createUserAccountSchema,
  updateUserRoleSchema,
  updateUserStatusSchema
} = require('../validators/userAccountValidator');

// All account management routes require administrator authorization
router.use(isAuthenticated, requireAdmin);

router.post('/', validateBody(createUserAccountSchema), userAccountController.createAccount);
router.get('/', userAccountController.listAccounts);
router.get('/:id', userAccountController.getAccountById);
router.patch('/:id/role', validateBody(updateUserRoleSchema), userAccountController.updateRole);
router.patch('/:id/status', validateBody(updateUserStatusSchema), userAccountController.updateStatus);
router.post('/:id/resend-activation', userAccountController.resendActivation);
router.post('/:id/reset-mfa', userAccountController.resetMfa);

module.exports = router;
