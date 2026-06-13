/**
 * API Response Utility
 * Standardized response format for all API endpoints
 */

class ApiResponse {
  constructor(statusCode, data, message = 'Success') {
    this.statusCode = statusCode;
    this.data = data;
    this.message = message;
    this.success = statusCode < 400;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Success response
 * @param {number} statusCode - HTTP status code
 * @param {any} data - Response data
 * @param {string} message - Response message
 * @returns {ApiResponse} Formatted response
 */
const successResponse = (statusCode = 200, data = null, message = 'Success') => {
  return new ApiResponse(statusCode, data, message);
};

/**
 * Error response
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Error message
 * @param {any} errors - Additional error details
 * @returns {object} Formatted error response
 */
const errorResponse = (statusCode = 500, message = 'Internal Server Error', errors = null) => {
  return {
    statusCode,
    data: null,
    message,
    success: false,
    ...(errors && { errors }),
    timestamp: new Date().toISOString(),
  };
};

module.exports = {
  ApiResponse,
  successResponse,
  errorResponse,
};
