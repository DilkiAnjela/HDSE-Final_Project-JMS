/**
 * Role-Based Access Control (RBAC) authorization middleware
 */

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const user = req.session?.authenticatedUser;
    if (!user) {
      return res.status(401).json({ success: false, error: 'Unauthorized. Authentication required.' });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden. You do not have sufficient permissions to access this resource.'
      });
    }

    next();
  };
}

const requireAdmin = requireRole('SYSTEM_ADMIN');

module.exports = {
  requireRole,
  requireAdmin
};
