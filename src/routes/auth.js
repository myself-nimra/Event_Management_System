/**
 * Authentication Routes
 */

const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController.v2');
const { authenticate } = require('../middleware/auth');

function initAuthRoutes(db) {
  const authController = new AuthController(db);

  /**
   * POST /api/v1/auth/signup
   * Register new user
   */
  router.post('/signup', authController.signup);

  /**
   * POST /api/v1/auth/login
   * Login user
   */
  router.post('/login', authController.login);

  /**
   * GET /api/v1/auth/me
   * Get current user info
   */
  router.get('/me', authenticate, authController.getCurrentUser);

  /**
   * PUT /api/v1/auth/profile
   * Update current user profile
   */
  router.put('/profile', authenticate, authController.updateProfile);

  /**
   * POST /api/v1/auth/change-password
   * Change current user password
   */
  router.post('/change-password', authenticate, authController.changePassword);

  /**
   * POST /api/v1/auth/forgot-password
   * Generate password reset token
   */
  router.post('/forgot-password', authController.forgotPassword);

  /**
   * POST /api/v1/auth/reset-password
   * Reset password with token
   */
  router.post('/reset-password', authController.resetPassword);

  /**
   * POST /api/v1/auth/logout
   * Logout user
   */
  router.post('/logout', authController.logout);

  return router;
}

module.exports = initAuthRoutes;
