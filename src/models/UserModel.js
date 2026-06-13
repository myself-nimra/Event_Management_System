/**
 * User Model
 * Handles database operations for Users table
 */

class UserModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create new user
   */
  async createUser(userData) {
    const { first_name, last_name, email, password_hash, phone, user_type, profile_image } = userData;
    
    const query = `
      INSERT INTO Users (First_Name, Last_Name, Email, Password_Hash, Phone, User_Type, Profile_Image)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    const result = await this.db.query(query, [
      first_name,
      last_name || null,
      email,
      password_hash,
      phone || null,
      user_type || 'Attendee',
      profile_image || null
    ]);
    
    return result.insertId;
  }

  /**
   * Find user by email
   */
  async findByEmail(email) {
    const query = `
      SELECT * FROM Users WHERE Email = ? LIMIT 1
    `;
    
    const results = await this.db.query(query, [email]);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Find user by ID
   */
  async findById(userId) {
    const query = `
      SELECT User_ID, First_Name, Last_Name, Email, Phone, User_Type, 
             Profile_Image, Is_Active, Email_Verified, Last_Login, Created_At
      FROM Users 
      WHERE User_ID = ? LIMIT 1
    `;
    
    const results = await this.db.query(query, [userId]);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Get user with password hash (for authentication)
   */
  async findByEmailWithPassword(email) {
    const query = `
      SELECT * FROM Users WHERE Email = ? AND Is_Active = TRUE LIMIT 1
    `;
    
    const results = await this.db.query(query, [email]);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Update user
   */
  async updateUser(userId, userData) {
    const fields = [];
    const values = [];

    if (userData.first_name !== undefined) {
      fields.push('First_Name = ?');
      values.push(userData.first_name);
    }
    if (userData.last_name !== undefined) {
      fields.push('Last_Name = ?');
      values.push(userData.last_name);
    }
    if (userData.phone !== undefined) {
      fields.push('Phone = ?');
      values.push(userData.phone);
    }
    if (userData.profile_image !== undefined) {
      fields.push('Profile_Image = ?');
      values.push(userData.profile_image);
    }
    if (userData.email_verified !== undefined) {
      fields.push('Email_Verified = ?');
      values.push(userData.email_verified);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(userId);

    const query = `
      UPDATE Users 
      SET ${fields.join(', ')}, Updated_At = CURRENT_TIMESTAMP
      WHERE User_ID = ?
    `;

    await this.db.query(query, values);
    return this.findById(userId);
  }

  /**
   * Update last login timestamp
   */
  async updateLastLogin(userId) {
    const query = `
      UPDATE Users 
      SET Last_Login = CURRENT_TIMESTAMP 
      WHERE User_ID = ?
    `;
    
    await this.db.query(query, [userId]);
  }

  /**
   * Set password reset token
   */
  async setResetToken(email, token) {
    const query = `
      UPDATE Users 
      SET Reset_Token = ?, Reset_Token_Expiry = DATE_ADD(NOW(), INTERVAL 1 HOUR)
      WHERE Email = ?
    `;
    
    await this.db.query(query, [token, email]);
  }

  /**
   * Find user by reset token
   */
  async findByResetToken(token) {
    const query = `
      SELECT * FROM Users 
      WHERE Reset_Token = ? 
        AND Reset_Token_Expiry > NOW()
        AND Is_Active = TRUE
      LIMIT 1
    `;
    
    const results = await this.db.query(query, [String(token || '').trim()]);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Update password
   */
  async updatePassword(userId, passwordHash) {
    const query = `
      UPDATE Users 
      SET Password_Hash = ?, Reset_Token = NULL, Reset_Token_Expiry = NULL
      WHERE User_ID = ?
    `;
    
    await this.db.query(query, [passwordHash, userId]);
  }

  /**
   * Toggle user active status
   */
  async toggleActiveStatus(userId, isActive) {
    const query = `
      UPDATE Users 
      SET Is_Active = ?
      WHERE User_ID = ?
    `;
    
    await this.db.query(query, [isActive, userId]);
  }

  /**
   * Get all users (admin)
   */
  async getAllUsers(filters = {}) {
    let query = `
      SELECT User_ID, First_Name, Last_Name, Email, Phone, User_Type, 
             Is_Active, Email_Verified, Last_Login, Created_At
      FROM Users
      WHERE 1=1
    `;
    const params = [];

    if (filters.user_type) {
      query += ` AND User_Type = ?`;
      params.push(filters.user_type);
    }

    if (filters.is_active !== undefined) {
      query += ` AND Is_Active = ?`;
      params.push(filters.is_active);
    }

    if (filters.search) {
      query += ` AND (First_Name LIKE ? OR Last_Name LIKE ? OR Email LIKE ?)`;
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ` ORDER BY Created_At DESC`;

    if (filters.limit) {
      const limit = parseInt(filters.limit, 10) || 20;
      const offset = parseInt(filters.offset, 10) || 0;
      query += ` LIMIT ${limit}`;
      if (offset > 0) {
        query += ` OFFSET ${offset}`;
      }
    }

    return await this.db.query(query, params);
  }

  /**
   * Get user count
   */
  async getUserCount(filters = {}) {
    let query = `SELECT COUNT(*) as count FROM Users WHERE 1=1`;
    const params = [];

    if (filters.user_type) {
      query += ` AND User_Type = ?`;
      params.push(filters.user_type);
    }

    if (filters.is_active !== undefined) {
      query += ` AND Is_Active = ?`;
      params.push(filters.is_active);
    }

    const results = await this.db.query(query, params);
    return results[0].count;
  }

  /**
   * Delete user (soft delete by setting inactive)
   */
  async deleteUser(userId) {
    const query = `
      UPDATE Users 
      SET Is_Active = FALSE
      WHERE User_ID = ?
    `;
    
    await this.db.query(query, [userId]);
  }
}

module.exports = UserModel;
