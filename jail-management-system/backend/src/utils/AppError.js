'use strict';

/**
 * Custom Operational Application Error Class
 */
class AppError extends Error {
  /**
   * @param {string} message - User-friendly error message
   * @param {number} statusCode - HTTP status code
   * @param {string} errorCode - Machine-readable error code
   * @param {Array} errors - Optional field-level error details
   */
  constructor(message, statusCode = 500, errorCode = 'INTERNAL_ERROR', errors = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.errors = Array.isArray(errors) ? errors : [];
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Invalid request parameters.', errorCode = 'BAD_REQUEST', errors = []) {
    return new AppError(message, 400, errorCode, errors);
  }

  static unauthorized(message = 'Authentication required. Please log in.', errorCode = 'UNAUTHORIZED') {
    return new AppError(message, 401, errorCode);
  }

  static forbidden(message = 'Access denied. You do not have sufficient permissions.', errorCode = 'FORBIDDEN') {
    return new AppError(message, 403, errorCode);
  }

  static notFound(message = 'The requested resource was not found.', errorCode = 'NOT_FOUND') {
    return new AppError(message, 404, errorCode);
  }

  static conflict(message = 'A conflict occurred with existing data.', errorCode = 'CONFLICT') {
    return new AppError(message, 409, errorCode);
  }

  static validation(message = 'Validation failed. Please verify your inputs.', errors = []) {
    return new AppError(message, 400, 'VALIDATION_ERROR', errors);
  }

  static payloadTooLarge(message = 'Uploaded file or payload exceeds maximum allowed size.', errorCode = 'PAYLOAD_TOO_LARGE') {
    return new AppError(message, 413, errorCode);
  }

  static tooManyRequests(message = 'Too many requests. Please slow down and try again later.', errorCode = 'RATE_LIMIT_EXCEEDED') {
    return new AppError(message, 429, errorCode);
  }

  static serviceUnavailable(message = 'Service is temporarily unavailable. Please try again shortly.', errorCode = 'SERVICE_UNAVAILABLE') {
    return new AppError(message, 503, errorCode);
  }

  static internal(message = 'An unexpected internal server error occurred.', errorCode = 'INTERNAL_ERROR') {
    return new AppError(message, 500, errorCode);
  }
}

module.exports = AppError;
