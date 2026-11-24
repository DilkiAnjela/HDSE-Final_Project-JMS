'use strict';

/**
 * Generates a consistent JSON error response object matching institutional guidelines
 * while preserving backward compatibility for existing tests and client consumers.
 *
 * @param {Object} options
 * @param {string} options.message - User-friendly error message
 * @param {string} [options.errorCode] - Machine-readable error code
 * @param {Array} [options.errors] - Field-level error details
 * @param {string} [options.requestId] - Unique request correlation ID
 * @param {string} [options.stack] - Optional stack trace (only in development)
 * @returns {Object} Standardized error response payload
 */
function createErrorResponse({
  message,
  errorCode = 'INTERNAL_ERROR',
  errors = [],
  requestId = null,
  stack = null
}) {
  const safeMessage = message || 'An unexpected error occurred.';
  const payload = {
    success: false,
    message: safeMessage,
    error: safeMessage, // Backward compatibility with existing tests checking res.data.error
    errorCode,
    errors: Array.isArray(errors) ? errors : []
  };

  // Provide details alias for backward compatibility
  if (payload.errors.length > 0) {
    payload.details = payload.errors;
  }

  if (requestId) {
    payload.requestId = requestId;
  }

  if (process.env.NODE_ENV !== 'production' && stack) {
    payload.stack = stack;
  }

  return payload;
}

module.exports = { createErrorResponse };
