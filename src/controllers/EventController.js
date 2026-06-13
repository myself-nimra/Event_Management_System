/**
 * Event Controller
 * Handles event CRUD operations using the MySQL-backed models.
 */

const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler } = require('../utils/errors');
const EventModel = require('../models/EventModel');
const TicketTypeModel = require('../models/TicketTypeModel');

class EventController {
  constructor(db) {
    this.db = db;
    this.eventModel = new EventModel(db);
    this.ticketTypeModel = new TicketTypeModel(db);
  }
  /**
   * Get all events with optional filters
   * @route GET /api/v1/events
   */
  getAllEvents = asyncHandler(async (req, res) => {
    const filters = { ...req.query };

    if (req.user?.user_type === 'Organizer' && !filters.organizer_id) {
      const organizerRows = await this.db.query(
        'SELECT Organizer_ID FROM Organizer WHERE User_ID = ? LIMIT 1',
        [req.user.user_id]
      );
      if (organizerRows[0]?.Organizer_ID) {
        filters.organizer_id = organizerRows[0].Organizer_ID;
      }
    }

    await this.ensureDefaultTicketsForUpcomingEvents();
    const events = await this.eventModel.getAllEvents(filters);

    res.status(200).json(
      successResponse(200, events, 'Events retrieved successfully')
    );
  });

  /**
   * Get event by ID
   * @route GET /api/v1/events/:id
   */
  getEventById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const event = await this.eventModel.getEventById(parseInt(id));
    let tickets = await this.ticketTypeModel.getTicketTypesByEventId(parseInt(id));

    if (tickets.length === 0 && event.Status !== 'Cancelled') {
      await this.ticketTypeModel.createTicketType({
        event_id: parseInt(id),
        name: 'General Admission',
        price: 0,
        total_available: Number(event.Total_Seats || 100),
      });
      tickets = await this.ticketTypeModel.getTicketTypesByEventId(parseInt(id));
    }

    res.status(200).json(
      successResponse(200, { ...event, tickets }, 'Event details retrieved successfully')
    );
  });

  /**
   * Create new event (Organizer only)
   * @route POST /api/v1/events
   */
  createEvent = asyncHandler(async (req, res) => {
    const { title, description, image_path, start_date, end_date, status, category_id, venue_id, organizer_id, total_seats, ticket_price } = req.body;

    let resolvedOrganizerId = organizer_id ? parseInt(organizer_id, 10) : null;

    if (!resolvedOrganizerId && req.user?.user_type === 'Organizer') {
      const organizerRows = await this.db.query(
        'SELECT Organizer_ID FROM Organizer WHERE User_ID = ? LIMIT 1',
        [req.user.user_id]
      );
      resolvedOrganizerId = organizerRows[0]?.Organizer_ID || null;
    }

    if (resolvedOrganizerId) {
      const organizerRows = await this.db.query(
        'SELECT Organizer_ID FROM Organizer WHERE Organizer_ID = ? OR User_ID = ? LIMIT 1',
        [resolvedOrganizerId, resolvedOrganizerId]
      );
      resolvedOrganizerId = organizerRows[0]?.Organizer_ID || resolvedOrganizerId;
    }

    if (!title || !start_date || !category_id || !venue_id || !resolvedOrganizerId) {
      return res.status(400).json(
        errorResponse(400, 'Title, start date, category, venue, and organizer are required')
      );
    }

    const eventId = await this.eventModel.createEvent({
      title,
      description,
      image_path,
      start_date,
      end_date,
      status,
      category_id,
      venue_id,
      organizer_id: resolvedOrganizerId,
      total_seats,
    });

    const seatCount = parseInt(total_seats, 10) || 0;
    if (seatCount > 0) {
      await this.ticketTypeModel.createTicketType({
        event_id: eventId,
        name: 'General Admission',
        price: parseFloat(ticket_price || 0),
        total_available: seatCount,
      });
    }

    const newEvent = await this.eventModel.getEventById(eventId);

    res.status(201).json(
      successResponse(201, newEvent, 'Event created successfully')
    );
  });

  /**
   * Update event
   * @route PUT /api/v1/events/:id
   */
  updateEvent = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const eventId = parseInt(id, 10);
    const previousTickets = await this.ticketTypeModel.getTicketTypesByEventId(eventId);
    const updatedEvent = await this.eventModel.updateEvent(parseInt(id), req.body);

    if (req.body.total_seats !== undefined || req.body.ticket_price !== undefined) {
      const tickets = previousTickets.length > 0 ? previousTickets : await this.ticketTypeModel.getTicketTypesByEventId(eventId);
      const firstTicket = tickets[0];
      const soldRows = await this.db.query(
        'SELECT COUNT(*) AS Sold FROM Registration WHERE Event_ID = ? AND Status = ?',
        [eventId, 'Confirmed']
      );
      const sold = Number(soldRows[0]?.Sold || 0);
      const desiredSeats = Math.max(Number(req.body.total_seats ?? updatedEvent.Total_Seats ?? 0), sold);
      const availableSeats = Math.max(desiredSeats - sold, 0);

      if (firstTicket) {
        await this.ticketTypeModel.updateTicketType(firstTicket.Ticket_Type_ID, {
          price: req.body.ticket_price !== undefined ? parseFloat(req.body.ticket_price || 0) : firstTicket.Price,
          total_available: availableSeats,
        });
      } else if (desiredSeats > 0) {
        await this.ticketTypeModel.createTicketType({
          event_id: eventId,
          name: 'General Admission',
          price: parseFloat(req.body.ticket_price || 0),
          total_available: availableSeats,
        });
      }
    }

    const refreshedEvent = await this.eventModel.getEventById(eventId);

    res.status(200).json(
      successResponse(200, refreshedEvent, 'Event updated successfully')
    );
  });

  async ensureDefaultTicketsForUpcomingEvents() {
    await this.db.query(`
      INSERT INTO Ticket_Type (Event_ID, Name, Price, Total_Available)
      SELECT e.Event_ID, 'General Admission', 0, 100
      FROM Event e
      LEFT JOIN Ticket_Type tt ON e.Event_ID = tt.Event_ID
      WHERE e.Status <> 'Cancelled'
        AND tt.Ticket_Type_ID IS NULL
    `);

    await this.db.query(`
      UPDATE Event e
      SET e.Total_Seats = 100
      WHERE e.Status <> 'Cancelled'
        AND COALESCE(e.Total_Seats, 0) <= 0
    `);
  }

  /**
   * Delete event
   * @route DELETE /api/v1/events/:id
   */
  deleteEvent = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await this.eventModel.deleteEvent(parseInt(id));

    res.status(200).json(
      successResponse(200, null, 'Event deleted successfully')
    );
  });

  /**
   * Get all categories
   * @route GET /api/v1/categories
   */
  getCategories = asyncHandler(async (req, res) => {
    const categories = await this.db.query('SELECT * FROM Event_Category ORDER BY Category_ID');

    res.status(200).json(
      successResponse(200, categories, 'Categories retrieved successfully')
    );
  });

  /**
   * Get all venues
   * @route GET /api/v1/venues
   */
  getVenues = asyncHandler(async (req, res) => {
    const { city } = req.query;

    let query = 'SELECT * FROM Venue WHERE 1=1';
    const params = [];

    if (city) {
      query += ' AND City LIKE ?';
      params.push(`%${city}%`);
    }

    query += ' ORDER BY Venue_ID';

    const venues = await this.db.query(query, params);

    res.status(200).json(
      successResponse(200, venues, 'Venues retrieved successfully')
    );
  });

  /**
   * Create venue
   * @route POST /api/v1/venues
   */
  createVenue = asyncHandler(async (req, res) => {
    const { name, address, city, contact_number, max_capacity, venue_type } = req.body;

    if (!name || !city) {
      return res.status(400).json(
        errorResponse(400, 'Name and city are required')
      );
    }

    const result = await this.db.query(`
      INSERT INTO Venue (Name, Address, City, Contact_Number, Max_Capacity, Venue_Type)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [name, address || null, city, contact_number || null, max_capacity || 0, venue_type || 'Physical']);

    const newVenue = await this.db.query('SELECT * FROM Venue WHERE Venue_ID = ?', [result.insertId]);

    res.status(201).json(
      successResponse(201, newVenue[0], 'Venue created successfully')
    );
  });

  /**
   * Get ticket availability for an event
   * @route GET /api/v1/tickets/event/:eventId/availability
   */
  getTicketAvailability = asyncHandler(async (req, res) => {
    const { eventId } = req.params;
    const parsedEventId = parseInt(eventId, 10);
    let eventTickets = await this.ticketTypeModel.getTicketAvailability(parsedEventId);

    if (eventTickets.length === 0) {
      const event = await this.eventModel.getEventById(parsedEventId);
      if (event.Status !== 'Cancelled') {
        await this.ticketTypeModel.createTicketType({
          event_id: parsedEventId,
          name: 'General Admission',
          price: 0,
          total_available: Number(event.Available_Seats || event.Total_Seats || 100),
        });
        eventTickets = await this.ticketTypeModel.getTicketAvailability(parsedEventId);
      }
    }

    res.status(200).json(
      successResponse(200, eventTickets, 'Ticket availability retrieved')
    );
  });

  /**
   * Add ticket type to event
   * @route POST /api/v1/tickets
   */
  addTicketType = asyncHandler(async (req, res) => {
    const { event_id, name, price, total_available } = req.body;

    if (!event_id || !name || !price || !total_available) {
      return res.status(400).json(
        errorResponse(400, 'Event ID, name, price, and total available are required')
      );
    }

    const newTicket = await this.ticketTypeModel.createTicketType({
      event_id: parseInt(event_id),
      name,
      price: parseFloat(price),
      total_available: parseInt(total_available),
    });

    res.status(201).json(
      successResponse(201, newTicket, 'Ticket type added successfully')
    );
  });

  /**
   * Update ticket type
   * @route PUT /api/v1/tickets/:id
   */
  updateTicketType = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updatedTicket = await this.ticketTypeModel.updateTicketType(parseInt(id), req.body);

    res.status(200).json(
      successResponse(200, updatedTicket, 'Ticket type updated successfully')
    );
  });

  /**
   * Delete ticket type
   * @route DELETE /api/v1/tickets/:id
   */
  deleteTicketType = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await this.ticketTypeModel.deleteTicketType(parseInt(id));

    res.status(200).json(
      successResponse(200, null, 'Ticket type deleted successfully')
    );
  });
}

module.exports = EventController;
