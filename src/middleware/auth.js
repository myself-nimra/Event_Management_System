/**
 * Authentication Middleware
 * JWT token verification and user authentication
 */

const jwt = require('jsonwebtoken');
const { errorResponse } = require('../utils/response');

/**
 * Verify JWT token and attach user to request
 */
const authenticate = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json(
        errorResponse(401, 'Access denied. No token provided.')
      );
    }

    const token = authHeader.split(' ')[1];

    try {
      // Verify token
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production'
      );
      
      // Attach user info to request
      req.user = decoded;
      
      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json(
          errorResponse(401, 'Token expired. Please login again.')
        );
      }
      
      return res.status(401).json(
        errorResponse(401, 'Invalid token.')
      );
    }
  } catch (error) {
    return res.status(500).json(
      errorResponse(500, 'Authentication error.')
    );
  }
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      
      try {
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production'
        );
        req.user = decoded;
      } catch (error) {
        // Token invalid but don't fail - just continue without user
        req.user = null;
      }
    }
    
    next();
  } catch (error) {
    next();
  }
};

/**
 * Check if user has specific role(s)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(
        errorResponse(401, 'Access denied. Authentication required.')
      );
    }

    if (!roles.includes(req.user.user_type)) {
      return res.status(403).json(
        errorResponse(403, 'Access denied. Insufficient permissions.')
      );
    }

    next();
  };
};

/**
 * Admin only middleware
 */
const adminOnly = authorize('Admin');

/**
 * Organizer or Admin middleware
 */
const organizerOrAdmin = authorize('Admin', 'Organizer');

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
  adminOnly,
  organizerOrAdmin,
};
