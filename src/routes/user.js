/**
 * User Dashboard Routes
 */

const express = require('express');
const UserDashboardController = require('../controllers/UserDashboardController');
const { authenticate } = require('../middleware/auth');

function initUserRoutes(db) {
  const router = express.Router();
  const userDashboardController = new UserDashboardController(db);

  router.use(authenticate);
  router.get('/dashboard', userDashboardController.getDashboard);
  router.post('/bookings/:id/cancel', userDashboardController.cancelBooking);

  return router;
}

module.exports = initUserRoutes;
