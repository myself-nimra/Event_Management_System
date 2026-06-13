/**
 * Feedback Routes
 */

const express = require('express');
const router = express.Router();
const AttendeeController = require('../controllers/AttendeeController');

function initFeedbackRoutes(db) {
  const attendeeController = new AttendeeController(db);

  /**
   * POST /api/v1/feedback
   * Submit feedback for an event
   */
  router.post('/', attendeeController.submitFeedback);

  /**
   * GET /api/v1/feedback/event/:eventId
   * Get feedback for an event
   */
  router.get('/event/:eventId', attendeeController.getEventFeedback);

  return router;
}

module.exports = initFeedbackRoutes;
