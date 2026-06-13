/**
 * Payment Model
 * Handles all database operations for payments
 */

const { DatabaseError, NotFoundError } = require('../utils/errors');

class PaymentModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a payment (called within transaction)
   * @param {object} connection - MySQL connection from transaction
   * @param {object} paymentData - Payment details
   * @returns {Promise<number>} Payment ID
   */
  async createPayment(connection, paymentData) {
    try {
      const query = `
        INSERT INTO Payment 
        (Booking_ID, Amount, Payment_Date, Payment_Method, Payment_Status)
        VALUES (?, ?, ?, ?, ?)
      `;

      const [result] = await connection.execute(query, [
        paymentData.booking_id,
        paymentData.amount,
        paymentData.payment_date || new Date(),
        paymentData.payment_method || 'Credit Card',
        paymentData.payment_status || 'Pending',
      ]);

      return result.insertId;
    } catch (error) {
      throw new DatabaseError('Failed to create payment', error);
    }
  }

  /**
   * Get payment by ID
   * @param {number} paymentId - Payment ID
   * @returns {Promise<object>} Payment details
   */
  async getPaymentById(paymentId) {
    try {
      const query = `
        SELECT p.* 
        FROM Payment p
        WHERE p.Payment_ID = ?
      `;

      const [results] = await this.db.query(query, [paymentId]);

      if (results.length === 0) {
        throw new NotFoundError(`Payment with ID ${paymentId} not found`);
      }

      return results[0];
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new DatabaseError('Failed to fetch payment', error);
    }
  }

  /**
   * Get payments by booking ID
   * @param {number} bookingId - Booking ID
   * @returns {Promise<array>} List of payments
   */
  async getPaymentsByBookingId(bookingId) {
    try {
      const query = `
        SELECT p.*
        FROM Payment p
        WHERE p.Booking_ID = ?
        ORDER BY p.Payment_Date DESC
      `;

      const [results] = await this.db.query(query, [bookingId]);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch payments', error);
    }
  }

  /**
   * Get total payment amount for a booking
   * @param {number} bookingId - Booking ID
   * @returns {Promise<number>} Total payment amount
   */
  async getTotalPaymentByBookingId(bookingId) {
    try {
      const query = `
        SELECT SUM(Amount) as total_paid
        FROM Payment
        WHERE Booking_ID = ? AND Payment_Status = 'Completed'
      `;

      const [results] = await this.db.query(query, [bookingId]);
      return results[0].total_paid || 0;
    } catch (error) {
      throw new DatabaseError('Failed to calculate total payment', error);
    }
  }

  /**
   * Update payment status
   * @param {number} paymentId - Payment ID
   * @param {string} paymentStatus - New payment status
   * @returns {Promise<object>} Updated payment
   */
  async updatePaymentStatus(paymentId, paymentStatus) {
    try {
      const query = `
        UPDATE Payment 
        SET Payment_Status = ?, Updated_At = CURRENT_TIMESTAMP
        WHERE Payment_ID = ?
      `;

      await this.db.query(query, [paymentStatus, paymentId]);
      return this.getPaymentById(paymentId);
    } catch (error) {
      throw new DatabaseError('Failed to update payment status', error);
    }
  }

  /**
   * Get payments summary for an organizer's events
   * @param {number} organizerId - Organizer ID
   * @param {string} startDate - Start date (optional)
   * @param {string} endDate - End date (optional)
   * @returns {Promise<object>} Payment summary
   */
  async getOrganizerPaymentsSummary(organizerId, startDate = null, endDate = null) {
    try {
      let query = `
        SELECT 
          COUNT(p.Payment_ID) as total_payments,
          SUM(p.Amount) as total_amount,
          AVG(p.Amount) as average_amount,
          p.Payment_Status,
          p.Payment_Method,
          COUNT(*) as count
        FROM Payment p
        JOIN Booking b ON p.Booking_ID = b.Booking_ID
        JOIN Registration r ON b.Booking_ID = r.Booking_ID
        JOIN Event e ON r.Event_ID = e.Event_ID
        WHERE e.Organizer_ID = ?
      `;

      const params = [organizerId];

      if (startDate) {
        query += ` AND p.Payment_Date >= ?`;
        params.push(startDate);
      }

      if (endDate) {
        query += ` AND p.Payment_Date <= ?`;
        params.push(endDate);
      }

      query += ` GROUP BY p.Payment_Status, p.Payment_Method`;

      const [results] = await this.db.query(query, params);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch payment summary', error);
    }
  }
}

module.exports = PaymentModel;
