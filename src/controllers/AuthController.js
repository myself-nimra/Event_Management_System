/**
 * Authentication Controller
 * Handles user registration, login, and session management
 */

const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler, ValidationError, ConflictError, UnauthorizedError } = require('../utils/errors');
const bcryptjs = require('bcryptjs');

// Simple in-memory user store (in production, use database)
// This is a temporary solution - in production store users in database
let users = [];
let userSessions = {};

class AuthController {
  /**
   * User signup/registration
   * @route POST /api/v1/auth/signup
   */
  signup = asyncHandler(async (req, res) => {
    const { first_name, last_name, email, password, phone, user_type = 'Attendee' } = req.body;

    // Validation
    if (!first_name || !email || !password) {
      return res.status(400).json(
        errorResponse(400, 'First name, email, and password are required')
      );
    }

    // Check if user already exists
    if (users.find(u => u.email === email)) {
      return res.status(409).json(
        errorResponse(409, 'Email already registered')
      );
    }

    // Hash password
    const hashedPassword = await bcryptjs.hash(password, 10);

    // Create user
    const user = {
      user_id: users.length + 1,
      first_name,
      last_name,
      email,
      password: hashedPassword,
      phone,
      user_type, // 'Attendee', 'Organizer', 'Admin'
      created_at: new Date(),
    };

    users.push(user);

    // Generate session token
    const token = Buffer.from(JSON.stringify({ user_id: user.user_id, email: user.email })).toString('base64');
    userSessions[token] = user.user_id;

    res.status(201).json(
      successResponse(
        201,
        {
          user_id: user.user_id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          user_type: user.user_type,
          token,
        },
        'Registration successful'
      )
    );
  });

  /**
   * User login
   * @route POST /api/v1/auth/login
   */
  login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json(
        errorResponse(400, 'Email and password are required')
      );
    }

    // Find user
    const user = users.find(u => u.email === email);

    if (!user) {
      return res.status(401).json(
        errorResponse(401, 'Invalid email or password')
      );
    }

    // Verify password
    const isPasswordValid = await bcryptjs.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json(
        errorResponse(401, 'Invalid email or password')
      );
    }

    // Generate session token
    const token = Buffer.from(JSON.stringify({ user_id: user.user_id, email: user.email })).toString('base64');
    userSessions[token] = user.user_id;

    res.status(200).json(
      successResponse(
        200,
        {
          user_id: user.user_id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          user_type: user.user_type,
          phone: user.phone,
          token,
        },
        'Login successful'
      )
    );
  });

  /**
   * Get current user
   * @route GET /api/v1/auth/me
   */
  getCurrentUser = asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token || !userSessions[token]) {
      return res.status(401).json(
        errorResponse(401, 'Unauthorized')
      );
    }

    const userId = userSessions[token];
    const user = users.find(u => u.user_id === userId);

    if (!user) {
      return res.status(401).json(
        errorResponse(401, 'User not found')
      );
    }

    res.status(200).json(
      successResponse(200, {
        user_id: user.user_id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        user_type: user.user_type,
        phone: user.phone,
      })
    );
  });

  /**
   * User logout
   * @route POST /api/v1/auth/logout
   */
  logout = asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (token && userSessions[token]) {
      delete userSessions[token];
    }

    res.status(200).json(
      successResponse(200, null, 'Logout successful')
    );
  });
}

module.exports = AuthController;
