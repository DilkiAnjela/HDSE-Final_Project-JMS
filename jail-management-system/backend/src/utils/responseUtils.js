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

function errorResponse(res, message, statusCode = 400, details = null) {
  const payload = {
    success: false,
    error: message
  };
  if (details) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  successResponse,
  errorResponse
};
