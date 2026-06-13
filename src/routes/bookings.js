/**
 * Booking Routes
 * Routes for booking and checkout operations
 */

const express = require('express');
const router = express.Router();
const BookingCheckoutController = require('../controllers/BookingCheckoutController');

/**
 * Initialize routes with database connection
 * @param {object} db - Database connection pool
 * @returns {Router} Configured router
 */
function initBookingRoutes(db) {
  const checkoutController = new BookingCheckoutController(db);

  /**
   * POST /api/v1/bookings/checkout
   * Complete ticket checkout process with transaction
   * 
   * Body:
   * {
   *   "attendee_id": 1,
   *   "tickets": [
   *     {
   *       "ticket_type_id": 1,
   *       "quantity": 2
   *     },
   *     {
   *       "ticket_type_id": 2,
   *       "quantity": 1
   *     }
   *   ],
   *   "payment_method": "Credit Card"
   * }
   * 
   * Response:
   * {
   *   "statusCode": 201,
   *   "data": {
   *     "booking": { ... },
   *     "transaction_summary": {
   *       "booking_id": 1,
   *       "payment_id": 1,
   *       "total_registrations": 3,
   *       "total_amount": 150.00,
   *       "payment_status": "Pending",
   *       "registration_status": "Confirmed"
   *     }
   *   },
   *   "message": "Checkout successful. Payment verification pending.",
   *   "success": true,
   *   "timestamp": "2026-06-10T10:30:00.000Z"
   * }
   */
  router.post('/checkout', checkoutController.checkout);

  /**
   * GET /api/v1/bookings/attendee/:attendeeId
   * Retrieve all bookings for an attendee
   */
  router.get('/attendee/:attendeeId', checkoutController.getAttendeeBookings);

  /**
   * GET /api/v1/bookings/:id
   * Retrieve booking details with registrations and payments
   */
  router.get('/:id', checkoutController.getBookingDetails);

  /**
   * PUT /api/v1/bookings/:id/payment-status
   * Update booking payment status (called after payment gateway confirmation)
   * 
   * Body:
   * {
   *   "payment_status": "Completed"
   * }
   */
  router.put('/:id/payment-status', checkoutController.updatePaymentStatus);

  /**
   * POST /api/v1/bookings/:id/cancel
   * Cancel booking and restore ticket availability
   */
  router.post('/:id/cancel', checkoutController.cancelBooking);

  return router;
}

module.exports = initBookingRoutes;
