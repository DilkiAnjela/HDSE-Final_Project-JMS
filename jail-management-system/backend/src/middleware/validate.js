'use strict';

const { createErrorResponse } = require('../utils/errorResponse');

/**
 * Zod schema request validation middleware for bodies, queries, and route parameters
 */

function validateBody(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (req.file && req.file.path) {
        try {
          const fs = require('fs');
          if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        } catch (_) {}
      }
      if (err.errors) {
        const errorMessages = err.errors.map(e => ({
          field: Array.isArray(e.path) ? e.path.join('.') : '',
          message: e.message
        }));
        return res.status(400).json(
          createErrorResponse({
            message: 'Validation failed. Please verify your inputs.',
            errorCode: 'VALIDATION_ERROR',
            errors: errorMessages,
            requestId: req.id || req.headers['x-request-id']
          })
        );
      }
      return res.status(400).json(
        createErrorResponse({
          message: err.message || 'Validation failed.',
          errorCode: 'VALIDATION_ERROR',
          requestId: req.id || req.headers['x-request-id']
        })
      );
    }
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    try {
      const parsed = schema.parse(req.query);
      req.validatedQuery = parsed;
      try {
        Object.assign(req.query, parsed);
      } catch {
        Object.defineProperty(req, 'query', {
          value: parsed,
          writable: true,
          configurable: true,
          enumerable: true
        });
      }
      next();
    } catch (err) {
      if (err.errors) {
        const errorMessages = err.errors.map(e => ({
          field: Array.isArray(e.path) ? e.path.join('.') : '',
          message: e.message
        }));
        return res.status(400).json(
          createErrorResponse({
            message: 'Invalid query parameters.',
            errorCode: 'INVALID_QUERY_PARAMETERS',
            errors: errorMessages,
            requestId: req.id || req.headers['x-request-id']
          })
        );
      }
      return res.status(400).json(
        createErrorResponse({
          message: err.message || 'Invalid query parameters.',
          errorCode: 'INVALID_QUERY_PARAMETERS',
          requestId: req.id || req.headers['x-request-id']
        })
      );
    }
  };
}

function validateParams(schema) {
  return (req, res, next) => {
    try {
      req.params = schema.parse(req.params);
      next();
    } catch (err) {
      if (err.errors) {
        const errorMessages = err.errors.map(e => ({
          field: Array.isArray(e.path) ? e.path.join('.') : '',
          message: e.message
        }));
        return res.status(400).json(
          createErrorResponse({
            message: 'Invalid URL parameters.',
            errorCode: 'INVALID_URL_PARAMETERS',
            errors: errorMessages,
            requestId: req.id || req.headers['x-request-id']
          })
        );
      }
      return res.status(400).json(
        createErrorResponse({
          message: err.message || 'Invalid URL parameters.',
          errorCode: 'INVALID_URL_PARAMETERS',
          requestId: req.id || req.headers['x-request-id']
        })
      );
    }
  };
}

module.exports = {
  validateBody,
  validateQuery,
  validateParams
};
