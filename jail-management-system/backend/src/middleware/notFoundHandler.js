'use strict';

const { createErrorResponse } = require('../utils/errorResponse');

/**
 * 404 Not Found Middleware for unhandled routes
 */
function notFoundHandler(req, res, next) {
  const requestId = req.id || req.headers['x-request-id'] || null;
  const message = `The requested endpoint ${req.method} ${req.originalUrl || req.url} does not exist on this server.`;

  return res.status(404).json(
    createErrorResponse({
      message,
      errorCode: 'NOT_FOUND',
      requestId
    })
  );
}

module.exports = { notFoundHandler };
