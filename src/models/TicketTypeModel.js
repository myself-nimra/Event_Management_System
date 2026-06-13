/**
 * Ticket Type Model
 * Handles all database operations for ticket types and inventory
 */

const { DatabaseError, NotFoundError, ConflictError } = require('../utils/errors');

class TicketTypeModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Get ticket type by ID
   * @param {number} ticketTypeId - Ticket Type ID
   * @returns {Promise<object>} Ticket type details
   */
  async getTicketTypeById(ticketTypeId) {
    try {
      const query = `
        SELECT * 
        FROM Ticket_Type
        WHERE Ticket_Type_ID = ?
      `;

      const results = await this.db.query(query, [ticketTypeId]);

      if (results.length === 0) {
        throw new NotFoundError(`Ticket type with ID ${ticketTypeId} not found`);
      }

      return results[0];
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new DatabaseError('Failed to fetch ticket type', error);
    }
  }

  /**
   * Get all ticket types for an event
   * @param {number} eventId - Event ID
   * @returns {Promise<array>} List of ticket types
   */
  async getTicketTypesByEventId(eventId) {
    try {
      const query = `
        SELECT * 
        FROM Ticket_Type
        WHERE Event_ID = ?
        ORDER BY Ticket_Type_ID ASC
      `;

      const results = await this.db.query(query, [eventId]);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch ticket types', error);
    }
  }

  /**
   * Get ticket availability for an event (including sold count)
   * @param {number} eventId - Event ID
   * @returns {Promise<array>} Ticket types with availability
   */
  async getTicketAvailability(eventId) {
    try {
      const query = `
        SELECT 
          tt.*,
          COALESCE(COUNT(r.Registration_ID), 0) as Tickets_Sold,
          tt.Total_Available as Tickets_Available
        FROM Ticket_Type tt
        LEFT JOIN Registration r ON tt.Ticket_Type_ID = r.Ticket_Type_ID 
          AND r.Status = 'Confirmed'
        WHERE tt.Event_ID = ?
        GROUP BY tt.Ticket_Type_ID
        ORDER BY tt.Ticket_Type_ID ASC
      `;

      const results = await this.db.query(query, [eventId]);
      return results;
    } catch (error) {
      throw new DatabaseError('Failed to fetch ticket availability', error);
    }
  }

  /**
   * Check if tickets are available (used in transaction)
   * @param {object} connection - MySQL connection from transaction
   * @param {number} ticketTypeId - Ticket Type ID
   * @param {number} quantityNeeded - Number of tickets needed
   * @returns {Promise<boolean>} True if tickets available
   */
  async checkAvailability(connection, ticketTypeId, quantityNeeded = 1) {
    try {
      const query = `
        SELECT 
          tt.Total_Available,
          tt.Total_Available as Tickets_Available
        FROM Ticket_Type tt
        WHERE tt.Ticket_Type_ID = ?
        FOR UPDATE
      `;

      const [results] = await connection.execute(query, [ticketTypeId]);

      if (results.length === 0) {
        throw new NotFoundError(`Ticket type with ID ${ticketTypeId} not found`);
      }

      const availableTickets = results[0].Tickets_Available;

      if (availableTickets < quantityNeeded) {
        throw new ConflictError(
          `Insufficient tickets available. Requested: ${quantityNeeded}, Available: ${availableTickets}`
        );
      }

      return true;
    } catch (error) {
      if (error instanceof NotFoundError || error instanceof ConflictError) throw error;
      throw new DatabaseError('Failed to check ticket availability', error);
    }
  }

  /**
   * Create a new ticket type
   * @param {object} ticketData - Ticket type details
   * @returns {Promise<object>} Created ticket type
   */
  async createTicketType(ticketData) {
    try {
      const query = `
        INSERT INTO Ticket_Type (Event_ID, Name, Price, Total_Available)
        VALUES (?, ?, ?, ?)
      `;

      const result = await this.db.query(query, [
        ticketData.event_id,
        ticketData.name,
        ticketData.price,
        ticketData.total_available,
      ]);

      return this.getTicketTypeById(result.insertId);
    } catch (error) {
      throw new DatabaseError('Failed to create ticket type', error);
    }
  }

  /**
   * Update ticket type
   * @param {number} ticketTypeId - Ticket Type ID
   * @param {object} ticketData - Updated data
   * @returns {Promise<object>} Updated ticket type
   */
  async updateTicketType(ticketTypeId, ticketData) {
    try {
      let query = 'UPDATE Ticket_Type SET ';
      const updates = [];
      const values = [];

      if (ticketData.name !== undefined) {
        updates.push('Name = ?');
        values.push(ticketData.name);
      }

      if (ticketData.price !== undefined) {
        updates.push('Price = ?');
        values.push(ticketData.price);
      }

      if (ticketData.total_available !== undefined) {
        updates.push('Total_Available = ?');
        values.push(ticketData.total_available);
      }

      updates.push('Updated_At = CURRENT_TIMESTAMP');
      query += updates.join(', ') + ' WHERE Ticket_Type_ID = ?';
      values.push(ticketTypeId);

      await this.db.query(query, values);
      return this.getTicketTypeById(ticketTypeId);
    } catch (error) {
      throw new DatabaseError('Failed to update ticket type', error);
    }
  }

  /**
   * Delete ticket type
   * @param {number} ticketTypeId - Ticket Type ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteTicketType(ticketTypeId) {
    try {
      const query = 'DELETE FROM Ticket_Type WHERE Ticket_Type_ID = ?';
      const result = await this.db.query(query, [ticketTypeId]);

      if (result.affectedRows === 0) {
        throw new NotFoundError(`Ticket type with ID ${ticketTypeId} not found`);
      }

      return true;
    } catch (error) {
      if (error instanceof NotFoundError) throw error;
      throw new DatabaseError('Failed to delete ticket type', error);
    }
  }

  /**
   * Get event ticket summary
   * @param {number} eventId - Event ID
   * @returns {Promise<object>} Ticket summary for event
   */
  async getEventTicketSummary(eventId) {
    try {
      const query = `
        SELECT 
          SUM(tt.Total_Available) as Total_Tickets,
          SUM(tt.Price * (tt.Total_Available - COALESCE(COUNT(r.Registration_ID), 0))) as Potential_Revenue,
          SUM(tt.Price * COALESCE(COUNT(r.Registration_ID), 0)) as Expected_Revenue
        FROM Ticket_Type tt
        LEFT JOIN Registration r ON tt.Ticket_Type_ID = r.Ticket_Type_ID 
          AND r.Status = 'Confirmed'
        WHERE tt.Event_ID = ?
        GROUP BY tt.Event_ID
      `;

      const results = await this.db.query(query, [eventId]);
      return results.length > 0 ? results[0] : null;
    } catch (error) {
      throw new DatabaseError('Failed to fetch ticket summary', error);
    }
  }
}

module.exports = TicketTypeModel;
