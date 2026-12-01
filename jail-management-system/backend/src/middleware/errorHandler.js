'use strict';

const crypto = require('crypto');
const { createErrorResponse } = require('../utils/errorResponse');
const AppError = require('../utils/AppError');

/**
 * Centralized Application Error Handling Middleware
 * Ensures every error is returned in a standard, secure format without exposing
 * internal database credentials, stack traces, or technical secrets to clients.
 */
function errorHandler(err, req, res, next) {
  // If response has already started streaming, delegate to default Express handler
  if (res.headersSent) {
    return next(err);
  }

  // Ensure request has a unique correlation ID
  const requestId = req.id || req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('X-Request-Id', requestId);

  let statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message || 'An internal server error occurred.';
  let errorCode = err.errorCode || 'INTERNAL_ERROR';
  let errors = err.errors || [];

  // 1. Zod Validation Errors
  if (err.name === 'ZodError' || (err.errors && Array.isArray(err.errors) && err.errors[0]?.path)) {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = 'Validation failed. Please verify your input parameters.';
    errors = err.errors.map(e => ({
      field: Array.isArray(e.path) ? e.path.join('.') : (e.field || ''),
      message: e.message
    }));
  }

  // 2. MySQL Errors
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    errorCode = 'DUPLICATE_ENTRY';
    message = 'A record with this information already exists.';
    if (err.message && err.message.includes('staff_number')) {
      message = 'Staff number is already assigned.';
    } else if (err.message && err.message.includes('NIC')) {
      message = 'National Identity Card (NIC) number already registered.';
    } else if (err.message && err.message.includes('username')) {
      message = 'This username is already taken. Please choose another.';
    } else if (err.message && err.message.includes('email')) {
      message = 'This email address is already registered.';
    }
  } else if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 409;
    errorCode = 'FOREIGN_KEY_VIOLATION';
    message = 'Database constraint violation. Ensure all related entities exist.';
  } else if (err.code === 'ER_DATA_TOO_LONG') {
    statusCode = 400;
    errorCode = 'DATA_TOO_LONG';
    message = 'One or more submitted values exceed maximum permitted length.';
  } else if (err.code === 'ER_BAD_NULL_ERROR') {
    statusCode = 400;
    errorCode = 'REQUIRED_FIELD_MISSING';
    message = 'Required database field cannot be empty.';
  } else if (['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ETIMEDOUT', 'ER_ACCESS_DENIED_ERROR'].includes(err.code)) {
    statusCode = 503;
    errorCode = 'DATABASE_UNAVAILABLE';
    message = 'Database service is temporarily unavailable. Please try again shortly.';
  }

  // 3. Multer File Upload Errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      statusCode = 413;
      errorCode = 'PAYLOAD_TOO_LARGE';
      message = 'File size exceeds maximum permitted upload limit.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      statusCode = 400;
      errorCode = 'UNEXPECTED_FILE';
      message = `Unexpected upload field: ${err.field || 'file'}.`;
    } else {
      statusCode = 400;
      errorCode = 'FILE_UPLOAD_ERROR';
      message = err.message || 'File upload failed.';
    }
  }

  // Cleanup temporary file if an error occurred during request processing
  if (req.file && req.file.path) {
    try {
      const fs = require('fs');
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    } catch (_) {}
  }

  // 4. CSRF Errors
  if (err.code === 'EBADCSRFTOKEN' || (err.message && err.message.includes('CSRF'))) {
    statusCode = 403;
    errorCode = 'CSRF_ERROR';
    message = err.message || 'Invalid or missing CSRF token.';
  }

  // 5. Sanitization for 500 server errors (never leak raw SQL or internals)
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'An unexpected internal server error occurred.';
  }

  // Log error with correlation ID (avoid logging sensitive credentials)
  console.error(`[Error] [${requestId}] ${req.method} ${req.url}:`, message);

  const responsePayload = createErrorResponse({
    message,
    errorCode,
    errors,
    requestId,
    stack: err.stack
  });

  return res.status(statusCode).json(responsePayload);
}

module.exports = { errorHandler };
