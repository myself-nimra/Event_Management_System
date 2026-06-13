/**
 * Venue Routes
 */

const express = require('express');
const router = express.Router();
const EventController = require('../controllers/EventController');

function initVenueRoutes(db) {
  const eventController = new EventController(db);

  /**
   * GET /api/v1/venues
   * Get all venues
   */
  router.get('/', eventController.getVenues);

  /**
   * POST /api/v1/venues
   * Create new venue
   */
  router.post('/', eventController.createVenue);

  return router;
}

module.exports = initVenueRoutes;
