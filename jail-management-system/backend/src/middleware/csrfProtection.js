const { generateRandomToken, timingSafeEqual } = require('../utils/cryptoUtils');
require('dotenv').config();

/**
 * Validates whether an incoming HTTP Origin header is authorized
 * Supports localhost / 127.0.0.1 across dynamic development dev-server ports
 */
function isOriginAllowed(origin) {
  if (!origin) return true;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  if (origin === frontendUrl) return true;

  // In development mode, allow any localhost, 127.0.0.1, or IPv6 loopback on any port
  if (process.env.NODE_ENV !== 'production') {
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
    if (isLocal) return true;
  }

  const explicitAllowed = [
    frontendUrl,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:5000',
    'http://127.0.0.1:5000'
  ];
  return explicitAllowed.includes(origin);
}

/**
 * Validates whether an incoming Referer header origin is authorized
 */
function isRefererAllowed(referer) {
  if (!referer) return true;
  try {
    const url = new URL(referer);
    return isOriginAllowed(url.origin);
  } catch {
    return false;
  }
}

/**
 * Synchronizer Token CSRF Protection Middleware
 * Ties a cryptographically random token to the server-side session.
 * Enforces Origin/Referer allowed policy and validates X-CSRF-Token on state-changing requests.
 */
function csrfProtection(req, res, next) {
  // Ensure every active session has an assigned CSRF synchronizer token
  if (req.session && !req.session.csrfToken) {
    req.session.csrfToken = generateRandomToken(32);
  }

  // Expose current CSRF token in response header for client synchronization
  if (req.session?.csrfToken) {
    res.set('X-CSRF-Token', req.session.csrfToken);
  }

  // Safe HTTP methods do not mutate state and do not require token validation
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const origin = req.headers['origin'];
  const referer = req.headers['referer'];

  // 1. Origin / Referer Validation
  if (origin) {
    if (!isOriginAllowed(origin)) {
      return res.status(403).json({
        success: false,
        error: 'Cross-Site Request Forgery (CSRF) validation failed: Invalid origin'
      });
    }
  } else if (referer) {
    if (!isRefererAllowed(referer)) {
      return res.status(403).json({
        success: false,
        error: 'Cross-Site Request Forgery (CSRF) validation failed: Invalid referer'
      });
    }
  }

  // 2. Synchronizer Token Verification
  const clientToken = req.headers['x-csrf-token'] || req.body?._csrf;
  const sessionToken = req.session?.csrfToken;

  if (!clientToken) {
    return res.status(403).json({
      success: false,
      error: 'Cross-Site Request Forgery (CSRF) validation failed: Missing CSRF token'
    });
  }

  if (!sessionToken || !timingSafeEqual(String(clientToken), String(sessionToken))) {
    return res.status(403).json({
      success: false,
      error: 'Cross-Site Request Forgery (CSRF) validation failed: Invalid or expired CSRF token'
    });
  }

  next();
}

module.exports = {
  csrfProtection,
  isOriginAllowed
};
