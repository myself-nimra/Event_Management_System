/**
 * Category Routes
 */

const express = require('express');
const router = express.Router();
const EventController = require('../controllers/EventController');

function initCategoryRoutes(db) {
  const eventController = new EventController(db);

  /**
   * GET /api/v1/categories
   * Get all categories
   */
  router.get('/', eventController.getCategories);

  return router;
}

module.exports = initCategoryRoutes;
