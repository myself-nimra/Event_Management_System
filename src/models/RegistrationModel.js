/**
 * Registration Model
 * Handles all database operations for ticket registrations
 */

const { DatabaseError, NotFoundError } = require('../utils/errors');

class RegistrationModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a registration (called within transaction)
   * @param {object} connection - MySQL connection from transaction
   * @param {object} registrationData - Registration details
   * @returns {Promise<number>} Registration ID
   */
  async createRegistration(connection, registrationData) {
    try {
      const query = `
        INSERT INTO Registration 
        (Booking_ID, Event_ID, Ticket_Type_ID, Registration_Date, Status)
        VALUES (?, ?, ?, ?, ?)
      `;

      const [result] = await connection.execute(query, [
        registrationData.booking_id,
        registrationData.event_id,
        registrationData.ticket_type_id,
        registrationData.registration_date || new Date(),
        registrationData.status || 'Confirmed',
      ]);

      return result.insertId;
    } catch (error) {
      throw new DatabaseError('Failed to create registration', error);
    }
  }

  /**
   * Get registration by ID
   * @param {number} registrationId - Registration ID
   * @returns {Promise<object>} Registration details
   */
  async getRegistrationById(registrationId) {
    try {
      const query = `
        SELECT 
          r.*,
          e.Title as Event_Title,
          tt.Name as Ticket_Type_Name,
          tt.Price
        FROM Registration r
        JOIN Event e ON r.Event_ID = e.Event_ID
        JOIN Ticket_Type tt ON r.Ticket_Type_ID = tt.Ticket_Type_ID
        WHERE r.Registration_ID = ?
      `;

      const results = await this.db.query(query, [registrationId]);

      if (results.length === 0) {
        throw new NotFoundError(`Registration with ID ${registrationId} not found`);
      }

      return results[0];
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new DatabaseError('Failed to fetch registration', error);
    }
  }

  /**
   * Get registrations by booking ID
   * @param {number} bookingId - Booking ID
   * @returns {Promise<array>} List of registrations
   */
  async getRegistrationsByBookingId(bookingId) {
    try {
      const query = `
        SELECT 
          r.*,
          e.Title as Event_Title,
          tt.Name as Ticket_Type_Name,
          tt.Price
        FROM Registration r
        JOIN Event e ON r.Event_ID = e.Event_ID
        JOIN Ticket_Type tt ON r.Ticket_Type_ID = tt.Ticket_Type_ID
        WHERE r.Booking_ID = ?
        ORDER BY r.Registration_Date DESC
      `;

      const results = await this.db.query(query, [bookingId]);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch registrations', error);
    }
  }

  /**
   * Get registrations by event ID
   * @param {number} eventId - Event ID
   * @returns {Promise<array>} List of registrations
   */
  async getRegistrationsByEventId(eventId) {
    try {
      const query = `
        SELECT 
          r.*,
          a.First_Name,
          a.Last_Name,
          a.Email,
          tt.Name as Ticket_Type_Name,
          tt.Price
        FROM Registration r
        JOIN Booking b ON r.Booking_ID = b.Booking_ID
        JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
        JOIN Ticket_Type tt ON r.Ticket_Type_ID = tt.Ticket_Type_ID
        WHERE r.Event_ID = ?
        ORDER BY r.Registration_Date DESC
      `;

      const results = await this.db.query(query, [eventId]);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch event registrations', error);
    }
  }

  /**
   * Get attendee registrations by event
   * @param {number} attendeeId - Attendee ID
   * @param {number} eventId - Event ID
   * @returns {Promise<array>} List of registrations
   */
  async getAttendeeEventRegistrations(attendeeId, eventId) {
    try {
      const query = `
        SELECT 
          r.*,
          e.Title as Event_Title,
          tt.Name as Ticket_Type_Name,
          tt.Price
        FROM Registration r
        JOIN Booking b ON r.Booking_ID = b.Booking_ID
        JOIN Event e ON r.Event_ID = e.Event_ID
        JOIN Ticket_Type tt ON r.Ticket_Type_ID = tt.Ticket_Type_ID
        WHERE b.Attendee_ID = ? AND r.Event_ID = ?
        ORDER BY r.Registration_Date DESC
      `;

      const results = await this.db.query(query, [attendeeId, eventId]);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch attendee event registrations', error);
    }
  }

  /**
   * Count available tickets sold for a ticket type
   * @param {number} ticketTypeId - Ticket Type ID
   * @returns {Promise<number>} Count of registrations for this ticket type
   */
  async countTicketsSold(ticketTypeId) {
    try {
      const query = `
        SELECT COUNT(*) as count
        FROM Registration
        WHERE Ticket_Type_ID = ? AND Status = 'Confirmed'
      `;

      const results = await this.db.query(query, [ticketTypeId]);
      return results[0].count;
    } catch (error) {
      throw new DatabaseError('Failed to count tickets sold', error);
    }
  }

  /**
   * Update registration status
   * @param {number} registrationId - Registration ID
   * @param {string} status - New status
   * @returns {Promise<object>} Updated registration
   */
  async updateStatus(registrationId, status) {
    try {
      const query = `
        UPDATE Registration 
        SET Status = ?, Updated_At = CURRENT_TIMESTAMP
        WHERE Registration_ID = ?
      `;

      await this.db.query(query, [status, registrationId]);
      return this.getRegistrationById(registrationId);
    } catch (error) {
      throw new DatabaseError('Failed to update registration status', error);
    }
  }
}

module.exports = RegistrationModel;
