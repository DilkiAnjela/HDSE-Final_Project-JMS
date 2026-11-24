const { createErrorResponse } = require('../utils/errorResponse');

/**
 * Role-Based Access Control (RBAC) authorization middleware
 */

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const user = req.session?.authenticatedUser;
    if (!user) {
      return res.status(401).json(
        createErrorResponse({
          message: 'Unauthorized. Authentication required.',
          errorCode: 'UNAUTHORIZED',
          requestId: req.id || req.headers['x-request-id']
        })
      );
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json(
        createErrorResponse({
          message: 'Forbidden. You do not have sufficient permissions to access this resource.',
          errorCode: 'FORBIDDEN',
          requestId: req.id || req.headers['x-request-id']
        })
      );
    }

    next();
  };
}

const requireAdmin = requireRole('SYSTEM_ADMIN');

module.exports = {
  requireRole,
  requireAdmin
};
