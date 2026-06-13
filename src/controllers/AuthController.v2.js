/**
 * Authentication Controller - Database Version
 * Handles user registration, login, password reset with MySQL database
 */

const bcryptjs = require('bcryptjs');
const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler } = require('../utils/errors');
const { generateToken, generateResetToken } = require('../utils/jwt');
const UserModel = require('../models/UserModel');

class AuthController {
  constructor(db) {
    this.db = db;
    this.userModel = new UserModel(db);
  }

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

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json(
        errorResponse(400, 'Invalid email format')
      );
    }

    // Password strength validation
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) {
      return res.status(400).json(
        errorResponse(400, 'Password must be at least 8 characters and include uppercase, lowercase, and a number')
      );
    }

    // Check if user already exists
    const existingUser = await this.userModel.findByEmail(email);
    if (existingUser) {
      return res.status(409).json(
        errorResponse(409, 'Email already registered')
      );
    }

    // Hash password
    const hashedPassword = await bcryptjs.hash(password, 10);

    const userId = await this.db.transaction(async (connection) => {
      const [userResult] = await connection.execute(`
        INSERT INTO Users (First_Name, Last_Name, Email, Password_Hash, Phone, User_Type, Email_Verified)
        VALUES (?, ?, ?, ?, ?, ?, TRUE)
      `, [first_name, last_name || null, email, hashedPassword, phone || null, user_type]);

      if (user_type === 'Organizer') {
        await connection.execute(`
          INSERT INTO Organizer (User_ID, Name, Email, Phone)
          VALUES (?, ?, ?, ?)
        `, [userResult.insertId, `${first_name} ${last_name || ''}`.trim(), email, phone || null]);
      } else {
        await connection.execute(`
          INSERT INTO Attendee (User_ID, First_Name, Last_Name, Email, Phone, Password_Hash)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [userResult.insertId, first_name, last_name || null, email, phone || null, hashedPassword]);
      }

      return userResult.insertId;
    });

    // Get created user
    const user = await this.userModel.findById(userId);

    // Generate JWT token
    const token = generateToken({
      user_id: user.User_ID,
      email: user.Email,
      user_type: user.User_Type,
    });

    // Update last login
    await this.userModel.updateLastLogin(userId);

    res.status(201).json(
      successResponse(
        201,
        {
          user: {
            user_id: user.User_ID,
            first_name: user.First_Name,
            last_name: user.Last_Name,
            email: user.Email,
            phone: user.Phone,
            user_type: user.User_Type,
          },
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

    // Find user with password
    const user = await this.userModel.findByEmailWithPassword(email);

    if (!user) {
      return res.status(401).json(
        errorResponse(401, 'Invalid email or password')
      );
    }

    // Check if account is active
    if (!user.Is_Active) {
      return res.status(403).json(
        errorResponse(403, 'Account is deactivated. Please contact support.')
      );
    }

    // Verify password
    const isPasswordValid = await bcryptjs.compare(password, user.Password_Hash);

    if (!isPasswordValid) {
      return res.status(401).json(
        errorResponse(401, 'Invalid email or password')
      );
    }

    // Generate JWT token
    const token = generateToken({
      user_id: user.User_ID,
      email: user.Email,
      user_type: user.User_Type,
    });

    // Update last login
    await this.userModel.updateLastLogin(user.User_ID);

    res.status(200).json(
      successResponse(
        200,
        {
          user: {
            user_id: user.User_ID,
            first_name: user.First_Name,
            last_name: user.Last_Name,
            email: user.Email,
            phone: user.Phone,
            user_type: user.User_Type,
          },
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
    const user = await this.userModel.findById(req.user.user_id);

    if (!user) {
      return res.status(404).json(
        errorResponse(404, 'User not found')
      );
    }

    res.status(200).json(
      successResponse(200, {
        user_id: user.User_ID,
        first_name: user.First_Name,
        last_name: user.Last_Name,
        email: user.Email,
        phone: user.Phone,
        user_type: user.User_Type,
        profile_image: user.Profile_Image,
        email_verified: user.Email_Verified,
        last_login: user.Last_Login,
      })
    );
  });

  /**
   * Update user profile
   * @route PUT /api/v1/auth/profile
   */
  updateProfile = asyncHandler(async (req, res) => {
    const userId = req.user.user_id;
    const { first_name, last_name, phone } = req.body;

    const updatedUser = await this.userModel.updateUser(userId, {
      first_name,
      last_name,
      phone,
    });

    res.status(200).json(
      successResponse(200, {
        user_id: updatedUser.User_ID,
        first_name: updatedUser.First_Name,
        last_name: updatedUser.Last_Name,
        email: updatedUser.Email,
        phone: updatedUser.Phone,
        user_type: updatedUser.User_Type,
      }, 'Profile updated successfully')
    );
  });

  /**
   * Change password
   * @route POST /api/v1/auth/change-password
   */
  changePassword = asyncHandler(async (req, res) => {
    const userId = req.user.user_id;
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json(
        errorResponse(400, 'Current password and new password are required')
      );
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(new_password)) {
      return res.status(400).json(
        errorResponse(400, 'New password must be at least 8 characters and include uppercase, lowercase, and a number')
      );
    }

    // Get user with password
    const user = await this.db.query(
      'SELECT * FROM Users WHERE User_ID = ?',
      [userId]
    );

    if (user.length === 0) {
      return res.status(404).json(errorResponse(404, 'User not found'));
    }

    // Verify current password
    const isPasswordValid = await bcryptjs.compare(current_password, user[0].Password_Hash);

    if (!isPasswordValid) {
      return res.status(401).json(
        errorResponse(401, 'Current password is incorrect')
      );
    }

    // Hash new password
    const hashedPassword = await bcryptjs.hash(new_password, 10);

    // Update password
    await this.userModel.updatePassword(userId, hashedPassword);

    res.status(200).json(
      successResponse(200, null, 'Password changed successfully')
    );
  });

  /**
   * Forgot password - send reset token
   * @route POST /api/v1/auth/forgot-password
   */
  forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json(
        errorResponse(400, 'Email is required')
      );
    }

    const user = await this.userModel.findByEmail(email);

    if (!user) {
      // Don't reveal if email exists
      return res.status(200).json(
        successResponse(200, null, 'If the email exists, a reset link has been sent')
      );
    }

    // Generate reset token
    const resetToken = generateResetToken();
    // Save reset token
    await this.userModel.setResetToken(email, resetToken);
    try {
      await this.db.query(`
        INSERT INTO Email_Logs (Recipient_Email, Subject, Email_Type, Status, Sent_At)
        VALUES (?, 'Password reset instructions', 'Password_Reset', 'Sent', NOW())
      `, [email]);
    } catch (logError) {
      console.warn('Password reset email log skipped:', logError.message);
    }

    // In production, send email with reset link
    // For now, return token in response (dev only)
    res.status(200).json(
      successResponse(200, {
        message: 'Password reset token generated',
        reset_token: resetToken, // Remove in production
        reset_link: `${process.env.CORS_ORIGIN}/reset-password?token=${resetToken}`,
      }, 'Password reset instructions sent to email')
    );
  });

  /**
   * Reset password with token
   * @route POST /api/v1/auth/reset-password
   */
  resetPassword = asyncHandler(async (req, res) => {
    const { token, new_password } = req.body;

    if (!token || !new_password) {
      return res.status(400).json(
        errorResponse(400, 'Token and new password are required')
      );
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(new_password)) {
      return res.status(400).json(
        errorResponse(400, 'Password must be at least 8 characters and include uppercase, lowercase, and a number')
      );
    }

    // Find user by reset token
    const user = await this.userModel.findByResetToken(token);

    if (!user) {
      return res.status(400).json(
        errorResponse(400, 'Invalid or expired reset token')
      );
    }

    // Hash new password
    const hashedPassword = await bcryptjs.hash(new_password, 10);

    // Update password and clear reset token
    await this.userModel.updatePassword(user.User_ID, hashedPassword);
    try {
      await this.db.query(`
        INSERT INTO Notifications (User_ID, Type, Title, Message, Related_ID)
        VALUES (?, 'System', 'Password updated', 'Your password was reset successfully.', ?)
      `, [user.User_ID, user.User_ID]);
    } catch (notificationError) {
      console.warn('Password reset notification skipped:', notificationError.message);
    }

    res.status(200).json(
      successResponse(200, null, 'Password reset successful. Please login with new password.')
    );
  });

  /**
   * User logout (client-side token removal, optional server-side tracking)
   * @route POST /api/v1/auth/logout
   */
  logout = asyncHandler(async (req, res) => {
    // In a more complex system, you might invalidate the token here
    // For now, just send success response - client will remove token
    
    res.status(200).json(
      successResponse(200, null, 'Logout successful')
    );
  });
}

module.exports = AuthController;
