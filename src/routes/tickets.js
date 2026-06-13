/**
 * Ticket Routes
 */

const express = require('express');
const router = express.Router();
const EventController = require('../controllers/EventController');

function initTicketRoutes(db) {
  const eventController = new EventController(db);

  /**
   * GET /api/v1/tickets/event/:eventId/availability
   * Get ticket availability for event
   */
  router.get('/event/:eventId/availability', eventController.getTicketAvailability);

  /**
   * POST /api/v1/tickets
   * Add ticket type to event
   */
  router.post('/', eventController.addTicketType);

  /**
   * PUT /api/v1/tickets/:id
   * Update ticket type
   */
  router.put('/:id', eventController.updateTicketType);

  /**
   * DELETE /api/v1/tickets/:id
   * Delete ticket type
   */
  router.delete('/:id', eventController.deleteTicketType);

  return router;
}

module.exports = initTicketRoutes;
