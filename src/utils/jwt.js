/**
 * JWT Utility Functions
 * Token generation and verification
 */

const jwt = require('jsonwebtoken');

/**
 * Generate JWT access token
 */
const generateToken = (payload, expiresIn = null) => {
  const secret = process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production';
  const expiry = expiresIn || process.env.JWT_EXPIRES_IN || '24h';

  return jwt.sign(payload, secret, { expiresIn: expiry });
};

/**
 * Generate refresh token (longer expiry)
 */
const generateRefreshToken = (payload) => {
  const secret = process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production';
  return jwt.sign(payload, secret, { expiresIn: '7d' });
};

/**
 * Verify JWT token
 */
const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production';
  
  try {
    return jwt.verify(token, secret);
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Decode token without verification (useful for expired tokens)
 */
const decodeToken = (token) => {
  return jwt.decode(token);
};

/**
 * Generate password reset token
 */
const generateResetToken = () => {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
};

module.exports = {
  generateToken,
  generateRefreshToken,
  verifyToken,
  decodeToken,
  generateResetToken,
};
