const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateBody } = require('../middleware/validate');
const {
  loginSchema,
  mfaVerifySchema,
  createPasswordSchema,
  forgotPasswordSchema,
  validateResetTokenSchema,
  resetPasswordSchema,
  changePasswordSchema
} = require('../validators/authValidator');
const { loginLimiter, mfaLimiter, passwordResetLimiter } = require('../middleware/rateLimiter');
const { isAuthenticated, isMfaChallenged, isMfaSetupAllowed } = require('../middleware/authenticate');

// Public Authentication Flow
router.get('/csrf', (req, res) => {
  if (req.session && !req.session.csrfToken) {
    const { generateRandomToken } = require('../utils/cryptoUtils');
    req.session.csrfToken = generateRandomToken(32);
  }
  if (req.session) {
    req.session.save((err) => {
      if (err) {
        console.error('Error saving session on /csrf:', err);
      }
      res.set('X-CSRF-Token', req.session.csrfToken);
      return res.status(200).json({ success: true, csrfToken: req.session.csrfToken });
    });
  } else {
    return res.status(200).json({ success: true });
  }
});

router.get('/challenge-status', (req, res) => {
  if (req.session && req.session.mfaChallenge) {
    return res.status(200).json({
      success: true,
      hasChallenge: true,
      pendingMfaSetup: Boolean(req.session.mfaChallenge.pendingMfaSetup),
      user: {
        username: req.session.mfaChallenge.username,
        role: req.session.mfaChallenge.role,
        fullName: req.session.mfaChallenge.fullName
      }
    });
  }
  return res.status(200).json({
    success: true,
    hasChallenge: false,
    pendingMfaSetup: false
  });
});

router.get('/designations', authController.getStaffDesignations);
router.post('/login', loginLimiter, validateBody(loginSchema), authController.login);
router.post('/mfa/verify', mfaLimiter, isMfaChallenged, validateBody(mfaVerifySchema), authController.verifyMfa);
router.post('/activate', validateBody(createPasswordSchema), authController.activateAccount);

// Pre-auth Google Authenticator Setup Flow
router.post('/mfa/setup', isMfaSetupAllowed, authController.setupMfa);
router.post('/mfa/verify-setup', mfaLimiter, isMfaSetupAllowed, validateBody(mfaVerifySchema), authController.verifyMfaSetup);

// Password Recovery
router.post('/forgot-password', passwordResetLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/validate-reset-token', validateBody(validateResetTokenSchema), authController.validateResetToken);
router.post('/reset-password', passwordResetLimiter, validateBody(resetPasswordSchema), authController.resetPassword);

// Authenticated Session Endpoints
router.get('/me', isAuthenticated, authController.getMe);
router.post('/logout', isAuthenticated, authController.logout);
router.post('/change-password', isAuthenticated, validateBody(changePasswordSchema), authController.changePassword);

module.exports = router;