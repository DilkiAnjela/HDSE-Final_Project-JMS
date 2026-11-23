/**
 * Centralized Application Error Handling Middleware
 */
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);

  // Handle MySQL Duplicate Entry Errors gracefully
  if (err.code === 'ER_DUP_ENTRY') {
    let message = 'A record with this information already exists.';
    if (err.message.includes('staff_number')) {
      message = 'Staff number is already assigned.';
    } else if (err.message.includes('NIC')) {
      message = 'National Identity Card (NIC) number already registered.';
    } else if (err.message.includes('username')) {
      message = 'This username is already taken. Please choose another.';
    }
    return res.status(409).json({
      success: false,
      error: message
    });
  }

  // Handle Foreign Key constraint failures
  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(409).json({
      success: false,
      error: 'Database constraint violation. Ensure all related entities exist.',
      details: err.message
    });
  }

  // Safe error response without leaking sensitive stack traces in production
  const response = {
    success: false,
    error: err.message || 'An internal server error occurred'
  };

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  console.error(`[Error] ${req.method} ${req.url}:`, err.message);

  return res.status(statusCode).json(response);
}

module.exports = { errorHandler };