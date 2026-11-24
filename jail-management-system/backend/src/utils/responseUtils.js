'use strict';

const { createErrorResponse } = require('./errorResponse');

/**
 * Standard API response formatters
 */

function successResponse(res, message, data = null, statusCode = 200) {
  const payload = {
    success: true,
    message
  };
  if (data !== null) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
}

function errorResponse(res, message, statusCode = 400, details = null, errorCode = null) {
  const code = errorCode || (statusCode === 404 ? 'NOT_FOUND' : statusCode === 401 ? 'UNAUTHORIZED' : statusCode === 403 ? 'FORBIDDEN' : statusCode === 409 ? 'CONFLICT' : 'BAD_REQUEST');
  const payload = createErrorResponse({
    message,
    errorCode: code,
    errors: details,
    requestId: res.req?.id || res.req?.headers?.['x-request-id']
  });

  return res.status(statusCode).json(payload);
}

module.exports = {
  successResponse,
  errorResponse
};
