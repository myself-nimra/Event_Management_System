/**
 * Booking Model
 * Handles all database operations for bookings
 */

const { DatabaseError, NotFoundError } = require('../utils/errors');

class BookingModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new booking (called within transaction)
   * @param {object} connection - MySQL connection from transaction
   * @param {object} bookingData - Booking details
   * @returns {Promise<number>} Booking ID
   */
  async createBooking(connection, bookingData) {
    try {
      const query = `
        INSERT INTO Booking (Attendee_ID, Booking_Date, Total_Amount, Payment_Status)
        VALUES (?, ?, ?, ?)
      `;

      const [result] = await connection.execute(query, [
        bookingData.attendee_id,
        bookingData.booking_date || new Date(),
        bookingData.total_amount,
        bookingData.payment_status || 'Pending',
      ]);

      return result.insertId;
    } catch (error) {
      throw new DatabaseError('Failed to create booking', error);
    }
  }

  /**
   * Get booking by ID
   * @param {number} bookingId - Booking ID
   * @returns {Promise<object>} Booking details
   */
  async getBookingById(bookingId) {
    try {
      const query = `
        SELECT 
          b.*,
          a.First_Name, 
          a.Last_Name, 
          a.Email as Attendee_Email,
          a.Phone
        FROM Booking b
        JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
        WHERE b.Booking_ID = ?
      `;

      const results = await this.db.query(query, [bookingId]);

      if (results.length === 0) {
        throw new NotFoundError(`Booking with ID ${bookingId} not found`);
      }

      return results[0];
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new DatabaseError('Failed to fetch booking', error);
    }
  }

  /**
   * Get bookings by attendee ID
   * @param {number} attendeeId - Attendee ID
   * @returns {Promise<array>} List of bookings
   */
  async getBookingsByAttendeeId(attendeeId) {
    try {
      const query = `
        SELECT b.* 
        FROM Booking b
        WHERE b.Attendee_ID = ?
        ORDER BY b.Booking_Date DESC
      `;

      const results = await this.db.query(query, [attendeeId]);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch attendee bookings', error);
    }
  }

  /**
   * Update booking payment status
   * @param {number} bookingId - Booking ID
   * @param {string} paymentStatus - New payment status
   * @returns {Promise<object>} Updated booking
   */
  async updatePaymentStatus(bookingId, paymentStatus) {
    try {
      const query = `
        UPDATE Booking 
        SET Payment_Status = ?, Updated_At = CURRENT_TIMESTAMP
        WHERE Booking_ID = ?
      `;

      await this.db.query(query, [paymentStatus, bookingId]);
      return this.getBookingById(bookingId);
    } catch (error) {
      throw new DatabaseError('Failed to update booking payment status', error);
    }
  }

  /**
   * Get booking with registrations and payments
   * @param {number} bookingId - Booking ID
   * @returns {Promise<object>} Complete booking details
   */
  async getBookingWithDetails(bookingId) {
    try {
      const query = `
        SELECT 
          b.*,
          a.First_Name, 
          a.Last_Name, 
          a.Email as Attendee_Email,
          JSON_ARRAYAGG(
            JSON_OBJECT(
              'Registration_ID', r.Registration_ID,
              'Event_ID', r.Event_ID,
              'Ticket_Type_ID', r.Ticket_Type_ID,
              'Status', r.Status,
              'Registration_Date', r.Registration_Date
            )
          ) as Registrations,
          JSON_ARRAYAGG(
            JSON_OBJECT(
              'Payment_ID', p.Payment_ID,
              'Amount', p.Amount,
              'Payment_Date', p.Payment_Date,
              'Payment_Method', p.Payment_Method,
              'Payment_Status', p.Payment_Status
            )
          ) as Payments
        FROM Booking b
        LEFT JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
        LEFT JOIN Registration r ON b.Booking_ID = r.Booking_ID
        LEFT JOIN Payment p ON b.Booking_ID = p.Booking_ID
        WHERE b.Booking_ID = ?
        GROUP BY b.Booking_ID
      `;

      const results = await this.db.query(query, [bookingId]);

      if (results.length === 0) {
        throw new NotFoundError(`Booking with ID ${bookingId} not found`);
      }

      return results[0];
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new DatabaseError('Failed to fetch booking details', error);
    }
  }
}

module.exports = BookingModel;
