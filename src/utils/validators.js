/**
 * Validation Utilities
 * Input validation and sanitization functions
 */

const { body, validationResult, param, query } = require('express-validator');
const { ValidationError } = require('./errors');

/**
 * Handle validation errors middleware
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {function} next - Express next middleware function
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorObj = {};
    errors.array().forEach((error) => {
      errorObj[error.param] = error.msg;
    });
    throw new ValidationError('Validation failed', errorObj);
  }
  next();
};

/**
 * Common validation rules
 */
const validators = {
  // Organizer validators
  createOrganizer: [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required')
      .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('email')
      .trim()
      .isEmail().withMessage('Valid email is required')
      .normalizeEmail(),
    body('phone')
      .optional()
      .trim()
      .matches(/^\+?[1-9]\d{1,14}$/).withMessage('Valid phone number is required'),
    body('website')
      .optional()
      .trim()
      .isURL().withMessage('Valid URL is required'),
  ],

  // Event validators
  createEvent: [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ min: 5, max: 150 }).withMessage('Title must be between 5 and 150 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 5000 }).withMessage('Description must not exceed 5000 characters'),
    body('start_date')
      .notEmpty().withMessage('Start date is required')
      .isISO8601().withMessage('Valid ISO8601 date is required'),
    body('end_date')
      .optional()
      .isISO8601().withMessage('Valid ISO8601 date is required'),
    body('category_id')
      .notEmpty().withMessage('Category ID is required')
      .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
    body('venue_id')
      .notEmpty().withMessage('Venue ID is required')
      .isInt({ min: 1 }).withMessage('Venue ID must be a positive integer'),
    body('organizer_id')
      .notEmpty().withMessage('Organizer ID is required')
      .isInt({ min: 1 }).withMessage('Organizer ID must be a positive integer'),
  ],

  // Venue validators
  createVenue: [
    body('name')
      .trim()
      .notEmpty().withMessage('Venue name is required')
      .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('address')
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage('Address must not exceed 200 characters'),
    body('city')
      .optional()
      .trim()
      .isLength({ max: 50 }).withMessage('City must not exceed 50 characters'),
    body('contact_number')
      .optional()
      .trim()
      .matches(/^\+?[1-9]\d{1,14}$/).withMessage('Valid phone number is required'),
    body('max_capacity')
      .optional()
      .isInt({ min: 1 }).withMessage('Max capacity must be a positive integer'),
  ],

  // Attendee validators
  createAttendee: [
    body('first_name')
      .trim()
      .notEmpty().withMessage('First name is required')
      .isLength({ min: 2, max: 50 }).withMessage('First name must be between 2 and 50 characters'),
    body('last_name')
      .optional()
      .trim()
      .isLength({ max: 50 }).withMessage('Last name must not exceed 50 characters'),
    body('email')
      .trim()
      .isEmail().withMessage('Valid email is required')
      .normalizeEmail(),
    body('phone')
      .optional()
      .trim()
      .matches(/^\+?[1-9]\d{1,14}$/).withMessage('Valid phone number is required'),
  ],

  // Ticket Type validators
  createTicketType: [
    body('event_id')
      .notEmpty().withMessage('Event ID is required')
      .isInt({ min: 1 }).withMessage('Event ID must be a positive integer'),
    body('name')
      .trim()
      .notEmpty().withMessage('Ticket type name is required')
      .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
    body('price')
      .notEmpty().withMessage('Price is required')
      .isDecimal({ decimal_digits: '1,2' }).withMessage('Price must be a valid decimal with up to 2 decimal places'),
    body('total_available')
      .notEmpty().withMessage('Total available tickets is required')
      .isInt({ min: 1 }).withMessage('Total available must be a positive integer'),
  ],

  // Feedback validators
  createFeedback: [
    body('event_id')
      .notEmpty().withMessage('Event ID is required')
      .isInt({ min: 1 }).withMessage('Event ID must be a positive integer'),
    body('attendee_id')
      .notEmpty().withMessage('Attendee ID is required')
      .isInt({ min: 1 }).withMessage('Attendee ID must be a positive integer'),
    body('rating')
      .notEmpty().withMessage('Rating is required')
      .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comments')
      .optional()
      .trim()
      .isLength({ max: 5000 }).withMessage('Comments must not exceed 5000 characters'),
  ],

  // ID validators
  validateId: param('id')
    .isInt({ min: 1 }).withMessage('ID must be a positive integer'),

  // Pagination validators
  validatePagination: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  ],
};

module.exports = {
  validators,
  handleValidationErrors,
  validationResult,
};
