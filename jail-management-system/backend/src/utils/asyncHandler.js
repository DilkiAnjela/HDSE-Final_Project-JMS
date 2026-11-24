'use strict';

/**
 * Wraps asynchronous Express route handlers and middleware to automatically
 * forward any unhandled exceptions or rejected promises to the centralized error handler.
 *
 * @param {Function} fn - Asynchronous Express middleware or controller function (req, res, next)
 * @returns {Function} Standard Express middleware handler
 */
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
