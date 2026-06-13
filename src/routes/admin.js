/**
 * Admin Routes
 * Protected management, reports, and moderation endpoints
 */

const express = require('express');
const AdminController = require('../controllers/AdminController');
const { authenticate, adminOnly } = require('../middleware/auth');

function initAdminRoutes(db) {
  const router = express.Router();
  const adminController = new AdminController(db);

  router.use(authenticate, adminOnly);

  router.get('/dashboard/stats', adminController.getDashboardStats);
  router.get('/users', adminController.getAllUsers);
  router.put('/users/:id/toggle-status', adminController.toggleUserStatus);
  router.delete('/users/:id', adminController.deleteUser);
  router.get('/bookings', adminController.getAllBookings);
  router.get('/events/:id/bookings', adminController.getEventBookingDetails);
  router.get('/reports/payments', adminController.getPaymentReports);
  router.get('/reports/event-revenue', adminController.getEventRevenueReport);
  router.get('/feedback', adminController.getAllFeedback);
  router.get('/contact-messages', adminController.getContactMessages);
  router.post('/contact-messages/:id/reply', adminController.replyToContact);

  return router;
}

module.exports = initAdminRoutes;
