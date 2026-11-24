const { createErrorResponse } = require('../utils/errorResponse');

/**
 * Authentication verification middlewares
 */

function isAuthenticated(req, res, next) {
  if (req.session && req.session.authenticatedUser) {
    return next();
  }
  return res.status(401).json(
    createErrorResponse({
      message: 'Authentication required. Please log in.',
      errorCode: 'UNAUTHORIZED',
      requestId: req.id || req.headers['x-request-id']
    })
  );
}

function isMfaChallenged(req, res, next) {
  if (req.session && req.session.mfaChallenge) {
    return next();
  }
  return res.status(401).json(
    createErrorResponse({
      message: 'No active MFA verification challenge. Please sign in.',
      errorCode: 'UNAUTHORIZED',
      requestId: req.id || req.headers['x-request-id']
    })
  );
}

function isMfaSetupAllowed(req, res, next) {
  if (req.session && (
    (req.session.mfaChallenge && req.session.mfaChallenge.pendingMfaSetup) ||
    req.session.authenticatedUser
  )) {
    return next();
  }
  return res.status(403).json(
    createErrorResponse({
      message: 'MFA setup is not authorized or session has expired.',
      errorCode: 'FORBIDDEN',
      requestId: req.id || req.headers['x-request-id']
    })
  );
}

module.exports = {
  isAuthenticated,
  isMfaChallenged,
  isMfaSetupAllowed
};