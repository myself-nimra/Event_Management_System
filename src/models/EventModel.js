/**
 * Event Model
 * Handles database operations for Events
 */

class EventModel {
  constructor(db) {
    this.db = db;
  }

  /**
   * Get all events with filters
   */
  async getAllEvents(filters = {}) {
    let query = `
      SELECT 
        e.Event_ID,
        e.Title,
        e.Description,
        e.Image_Path,
        e.Start_Date,
        e.End_Date,
        e.Status,
        CASE
          WHEN e.Total_Seats > 0 THEN e.Total_Seats
          WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
          ELSE 100
        END AS Total_Seats,
        COALESCE(sold.Tickets_Sold, e.Reserved_Seats, 0) AS Reserved_Seats,
        GREATEST(
          CASE
            WHEN e.Total_Seats > 0 THEN e.Total_Seats
            WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
            ELSE 100
          END - COALESCE(sold.Tickets_Sold, e.Reserved_Seats, 0),
          0
        ) AS Available_Seats,
        ec.Category_ID,
        ec.Category_Name,
        v.Venue_ID,
        v.Name AS Venue_Name,
        v.City,
        v.Address,
        o.Organizer_ID,
        o.Name AS Organizer_Name,
        e.Created_At
      FROM Event e
      LEFT JOIN Event_Category ec ON e.Category_ID = ec.Category_ID
      LEFT JOIN Venue v ON e.Venue_ID = v.Venue_ID
      LEFT JOIN Organizer o ON e.Organizer_ID = o.Organizer_ID
      LEFT JOIN (
        SELECT avail.Event_ID,
               COALESCE(avail.Total_Remaining, 0) + COALESCE(sold.Tickets_Sold, 0) AS Ticket_Capacity
        FROM (
          SELECT Event_ID, SUM(Total_Available) AS Total_Remaining
          FROM Ticket_Type
          GROUP BY Event_ID
        ) avail
        LEFT JOIN (
          SELECT Event_ID, COUNT(*) AS Tickets_Sold
          FROM Registration
          WHERE Status = 'Confirmed'
          GROUP BY Event_ID
        ) sold ON avail.Event_ID = sold.Event_ID
      ) ts ON e.Event_ID = ts.Event_ID
      LEFT JOIN (
        SELECT Event_ID, COUNT(*) AS Tickets_Sold
        FROM Registration
        WHERE Status = 'Confirmed'
        GROUP BY Event_ID
      ) sold ON e.Event_ID = sold.Event_ID
      WHERE 1=1
    `;
    const params = [];

    if (filters.search) {
      query += ` AND (e.Title LIKE ? OR e.Description LIKE ?)`;
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (filters.category_id) {
      query += ` AND e.Category_ID = ?`;
      params.push(filters.category_id);
    }

    if (filters.city) {
      query += ` AND v.City LIKE ?`;
      params.push(`%${filters.city}%`);
    }

    if (filters.status) {
      query += ` AND e.Status = ?`;
      params.push(filters.status);
    }

    if (filters.organizer_id) {
      query += ` AND e.Organizer_ID = ?`;
      params.push(filters.organizer_id);
    }

    // Date filters
    if (filters.start_date) {
      query += ` AND e.Start_Date >= ?`;
      params.push(filters.start_date);
    }

    if (filters.end_date) {
      query += ` AND e.End_Date <= ?`;
      params.push(filters.end_date);
    }

    query += ` ORDER BY e.Start_Date ASC`;

    if (filters.limit) {
      const limit = parseInt(filters.limit, 10) || 10;
      const offset = parseInt(filters.offset, 10) || 0;
      query += ` LIMIT ${limit}`;
      if (offset > 0) {
        query += ` OFFSET ${offset}`;
      }
    }

    return await this.db.query(query, params);
  }

  /**
   * Get event by ID with full details
   */
  async getEventById(eventId) {
    const query = `
      SELECT 
        e.*,
        ec.Category_Name,
        v.Name AS Venue_Name,
        v.Address AS Venue_Address,
        v.City,
        v.Contact_Number AS Venue_Contact,
        v.Max_Capacity AS Venue_Capacity,
        o.Name AS Organizer_Name,
        o.Email AS Organizer_Email,
        o.Phone AS Organizer_Phone,
        CASE
          WHEN e.Total_Seats > 0 THEN e.Total_Seats
          WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
          ELSE 100
        END AS Total_Seats,
        GREATEST(
          CASE
            WHEN e.Total_Seats > 0 THEN e.Total_Seats
            WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
            ELSE 100
          END - COALESCE(sold.Tickets_Sold, e.Reserved_Seats, 0),
          0
        ) AS Available_Seats
      FROM Event e
      LEFT JOIN Event_Category ec ON e.Category_ID = ec.Category_ID
      LEFT JOIN Venue v ON e.Venue_ID = v.Venue_ID
      LEFT JOIN Organizer o ON e.Organizer_ID = o.Organizer_ID
      LEFT JOIN (
        SELECT avail.Event_ID,
               COALESCE(avail.Total_Remaining, 0) + COALESCE(sold.Tickets_Sold, 0) AS Ticket_Capacity
        FROM (
          SELECT Event_ID, SUM(Total_Available) AS Total_Remaining
          FROM Ticket_Type
          GROUP BY Event_ID
        ) avail
        LEFT JOIN (
          SELECT Event_ID, COUNT(*) AS Tickets_Sold
          FROM Registration
          WHERE Status = 'Confirmed'
          GROUP BY Event_ID
        ) sold ON avail.Event_ID = sold.Event_ID
      ) ts ON e.Event_ID = ts.Event_ID
      LEFT JOIN (
        SELECT Event_ID, COUNT(*) AS Tickets_Sold
        FROM Registration
        WHERE Status = 'Confirmed'
        GROUP BY Event_ID
      ) sold ON e.Event_ID = sold.Event_ID
      WHERE e.Event_ID = ?
    `;

    const results = await this.db.query(query, [eventId]);
    
    if (results.length === 0) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    return results[0];
  }

  /**
   * Create new event
   */
  async createEvent(eventData) {
    const {
      title,
      description,
      image_path,
      start_date,
      end_date,
      status,
      category_id,
      venue_id,
      organizer_id,
      total_seats,
    } = eventData;

    const query = `
      INSERT INTO Event (
        Title, Description, Image_Path, Start_Date, End_Date, Status,
        Category_ID, Venue_ID, Organizer_ID, Total_Seats, Reserved_Seats
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `;

    const result = await this.db.query(query, [
      title,
      description || null,
      image_path || null,
      start_date,
      end_date || null,
      status || 'Upcoming',
      category_id,
      venue_id,
      organizer_id,
      total_seats || 0,
    ]);

    return result.insertId;
  }

  /**
   * Update event
   */
  async updateEvent(eventId, eventData) {
    const fields = [];
    const values = [];

    const allowedFields = {
      title: 'Title',
      description: 'Description',
      image_path: 'Image_Path',
      start_date: 'Start_Date',
      end_date: 'End_Date',
      status: 'Status',
      category_id: 'Category_ID',
      venue_id: 'Venue_ID',
      total_seats: 'Total_Seats',
    };

    for (const [key, dbField] of Object.entries(allowedFields)) {
      if (eventData[key] !== undefined) {
        fields.push(`${dbField} = ?`);
        values.push(eventData[key]);
      }
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(eventId);

    const query = `
      UPDATE Event 
      SET ${fields.join(', ')}, Updated_At = CURRENT_TIMESTAMP
      WHERE Event_ID = ?
    `;

    await this.db.query(query, values);
    return this.getEventById(eventId);
  }

  /**
   * Delete event
   */
  async deleteEvent(eventId) {
    const query = `DELETE FROM Event WHERE Event_ID = ?`;
    await this.db.query(query, [eventId]);
  }

  /**
   * Update reserved seats
   */
  async updateReservedSeats(eventId, increment = true, count = 1) {
    const operator = increment ? '+' : '-';
    const query = `
      UPDATE Event 
      SET Reserved_Seats = Reserved_Seats ${operator} ?
      WHERE Event_ID = ?
    `;

    await this.db.query(query, [count, eventId]);
  }

  /**
   * Get upcoming events
   */
  async getUpcomingEvents(limit = 10) {
    const query = `
      SELECT 
        e.Event_ID,
        e.Title,
        e.Description,
        e.Image_Path,
        e.Start_Date,
        e.End_Date,
        e.Status,
        ec.Category_Name,
        v.Name AS Venue_Name,
        v.City,
        CASE
          WHEN e.Total_Seats > 0 THEN e.Total_Seats
          WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
          ELSE 100
        END AS Total_Seats,
        GREATEST(
          CASE
            WHEN e.Total_Seats > 0 THEN e.Total_Seats
            WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
            ELSE 100
          END - COALESCE(sold.Tickets_Sold, e.Reserved_Seats, 0),
          0
        ) AS Available_Seats
      FROM Event e
      LEFT JOIN Event_Category ec ON e.Category_ID = ec.Category_ID
      LEFT JOIN Venue v ON e.Venue_ID = v.Venue_ID
      LEFT JOIN (
        SELECT avail.Event_ID,
               COALESCE(avail.Total_Remaining, 0) + COALESCE(sold.Tickets_Sold, 0) AS Ticket_Capacity
        FROM (
          SELECT Event_ID, SUM(Total_Available) AS Total_Remaining
          FROM Ticket_Type
          GROUP BY Event_ID
        ) avail
        LEFT JOIN (
          SELECT Event_ID, COUNT(*) AS Tickets_Sold
          FROM Registration
          WHERE Status = 'Confirmed'
          GROUP BY Event_ID
        ) sold ON avail.Event_ID = sold.Event_ID
      ) ts ON e.Event_ID = ts.Event_ID
      LEFT JOIN (
        SELECT Event_ID, COUNT(*) AS Tickets_Sold
        FROM Registration
        WHERE Status = 'Confirmed'
        GROUP BY Event_ID
      ) sold ON e.Event_ID = sold.Event_ID
      WHERE e.Status = 'Upcoming' 
        AND e.Start_Date >= NOW()
      ORDER BY e.Start_Date ASC
      LIMIT ${limit}
    `;

    return await this.db.query(query);
  }

  /**
   * Get event statistics
   */
  async getEventStats(eventId) {
    const query = `
      SELECT 
        e.Event_ID,
        e.Title,
        e.Total_Seats,
        e.Reserved_Seats,
        (e.Total_Seats - e.Reserved_Seats) AS Available_Seats,
        COUNT(DISTINCT b.Booking_ID) AS Total_Bookings,
        COUNT(r.Registration_ID) AS Total_Registrations,
        COALESCE(SUM(b.Total_Amount), 0) AS Total_Revenue,
        AVG(f.Rating) AS Average_Rating,
        COUNT(f.Feedback_ID) AS Total_Feedback
      FROM Event e
      LEFT JOIN Registration r ON e.Event_ID = r.Event_ID
      LEFT JOIN Booking b ON r.Booking_ID = b.Booking_ID
      LEFT JOIN Feedback f ON e.Event_ID = f.Event_ID
      WHERE e.Event_ID = ?
      GROUP BY e.Event_ID
    `;

    const results = await this.db.query(query, [eventId]);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Get event images
   */
  async getEventImages(eventId) {
    const query = `
      SELECT * FROM Event_Images 
      WHERE Event_ID = ? 
      ORDER BY Image_Type, Display_Order
    `;

    return await this.db.query(query, [eventId]);
  }

  /**
   * Add event image
   */
  async addEventImage(eventId, imagePath, imageType = 'Gallery', displayOrder = 0) {
    const query = `
      INSERT INTO Event_Images (Event_ID, Image_Path, Image_Type, Display_Order)
      VALUES (?, ?, ?, ?)
    `;

    const result = await this.db.query(query, [eventId, imagePath, imageType, displayOrder]);
    return result.insertId;
  }
}

module.exports = EventModel;
