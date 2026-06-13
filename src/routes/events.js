/**
 * Event Routes
 */

const express = require('express');
const router = express.Router();
const EventController = require('../controllers/EventController');
const { authenticate, organizerOrAdmin } = require('../middleware/auth');

function initEventRoutes(db) {
  const eventController = new EventController(db);

  /**
   * GET /api/v1/events
   * Get all events with filters
   */
  router.get('/', eventController.getAllEvents);

  /**
   * GET /api/v1/events/:id
   * Get event by ID
   */
  router.get('/:id', eventController.getEventById);

  /**
   * POST /api/v1/events
   * Create new event (Organizer only)
   */
  router.post('/', authenticate, organizerOrAdmin, eventController.createEvent);

  /**
   * PUT /api/v1/events/:id
   * Update event
   */
  router.put('/:id', authenticate, organizerOrAdmin, eventController.updateEvent);

  /**
   * DELETE /api/v1/events/:id
   * Delete event
   */
  router.delete('/:id', authenticate, organizerOrAdmin, eventController.deleteEvent);

  return router;
}

module.exports = initEventRoutes;
