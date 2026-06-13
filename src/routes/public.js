/**
 * Public Routes
 */

const express = require('express');
const PublicController = require('../controllers/PublicController');
const { authenticate } = require('../middleware/auth');

function initPublicRoutes(db) {
  const router = express.Router();
  const publicController = new PublicController(db);

  router.get('/faqs', publicController.getFaqs);
  router.get('/testimonials', publicController.getTestimonials);
  router.post('/contact-messages', publicController.createContactMessage);
  router.get('/notifications', authenticate, publicController.getNotifications);
  router.patch('/notifications/:id/read', authenticate, publicController.markNotificationRead);

  return router;
}

module.exports = initPublicRoutes;
