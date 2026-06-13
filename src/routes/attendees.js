/**
 * Attendee Routes
 */

const express = require('express');
const router = express.Router();
const AttendeeController = require('../controllers/AttendeeController');

function initAttendeeRoutes(db) {
  const attendeeController = new AttendeeController(db);

  /**
   * POST /api/v1/attendees
   * Register attendee
   */
  router.post('/', attendeeController.registerAttendee);

  /**
   * GET /api/v1/attendees/:id
   * Get attendee by ID
   */
  router.get('/:id', attendeeController.getAttendeeById);

  /**
   * PUT /api/v1/attendees/:id
   * Update attendee
   */
  router.put('/:id', attendeeController.updateAttendee);

  /**
   * GET /api/v1/attendees/:id/feedback
   * Get attendee's feedback
   */
  router.get('/:id/feedback', attendeeController.getAttendeeeFeedback);

  return router;
}

module.exports = initAttendeeRoutes;
