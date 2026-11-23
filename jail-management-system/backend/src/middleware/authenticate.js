/**
 * Authentication verification middlewares
 */

function isAuthenticated(req, res, next) {
  if (req.session && req.session.authenticatedUser) {
    return next();
  }
  return res.status(401).json({
    success: false,
    error: 'Authentication required. Please log in.'
  });
}

function isMfaChallenged(req, res, next) {
  if (req.session && req.session.mfaChallenge) {
    return next();
  }
  return res.status(401).json({
    success: false,
    error: 'No active MFA verification challenge. Please sign in.'
  });
}

function isMfaSetupAllowed(req, res, next) {
  if (req.session && (
    (req.session.mfaChallenge && req.session.mfaChallenge.pendingMfaSetup) ||
    req.session.authenticatedUser
  )) {
    return next();
  }
  return res.status(403).json({
    success: false,
    error: 'MFA setup is not authorized or session has expired.'
  });
}

module.exports = {
  isAuthenticated,
  isMfaChallenged,
  isMfaSetupAllowed
};