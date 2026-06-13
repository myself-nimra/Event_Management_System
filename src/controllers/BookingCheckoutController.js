/**
 * Booking Checkout Controller
 * Handles the complete ticket checkout transaction with ACID compliance
 * Transaction includes: Booking creation → Registration creation → Payment logging → Inventory decrement
 */

const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler, TransactionError, ValidationError, ConflictError } = require('../utils/errors');
const BookingModel = require('../models/BookingModel');
const RegistrationModel = require('../models/RegistrationModel');
const PaymentModel = require('../models/PaymentModel');
const TicketTypeModel = require('../models/TicketTypeModel');

class BookingCheckoutController {
  constructor(db) {
    this.db = db;
    this.bookingModel = new BookingModel(db);
    this.registrationModel = new RegistrationModel(db);
    this.paymentModel = new PaymentModel(db);
    this.ticketTypeModel = new TicketTypeModel(db);
  }

  /**
   * CORE TRANSACTION: Complete Ticket Checkout Process
   * 
   * Process Flow:
   * 1. Validate attendee exists
   * 2. Validate all ticket types exist and availability
   * 3. Calculate total amount
   * 4. BEGIN TRANSACTION
   * 5. Create Booking record
   * 6. For each ticket: Create Registration + Decrement Total_Available in Ticket_Type
   * 7. Create Payment record
   * 8. COMMIT TRANSACTION
   * 
   * @param {object} req - Express request
   * @param {object} res - Express response
   * @route POST /api/v1/bookings/checkout
   * @returns {object} Booking confirmation with ID and details
   */
  checkout = asyncHandler(async (req, res) => {
    const { attendee_id, tickets, payment_method = 'Credit Card' } = req.body;

    // Validation
    if (!attendee_id) {
      return res.status(400).json(
        errorResponse(400, 'Attendee ID is required')
      );
    }

    if (!Array.isArray(tickets) || tickets.length === 0) {
      return res.status(400).json(
        errorResponse(400, 'At least one ticket must be selected')
      );
    }

    try {
      // Validate all tickets before transaction
      let totalAmount = 0;
      const ticketDetails = [];

      for (const ticket of tickets) {
        if (!ticket.ticket_type_id || ticket.quantity < 1) {
          return res.status(400).json(
            errorResponse(400, 'Invalid ticket format. Each ticket must have ticket_type_id and quantity >= 1')
          );
        }

        // Fetch ticket type details
        const ticketType = await this.ticketTypeModel.getTicketTypeById(ticket.ticket_type_id);
        const ticketAvailability = await this.ticketTypeModel.getTicketAvailability(
          ticketType.Event_ID
        );

        // Find this ticket in availability list
        const availability = ticketAvailability.find(
          t => t.Ticket_Type_ID === ticket.ticket_type_id
        );

        if (!availability) {
          return res.status(404).json(
            errorResponse(404, `Ticket type ${ticket.ticket_type_id} not found`)
          );
        }

        if (availability.Tickets_Available < ticket.quantity) {
          return res.status(409).json(
            errorResponse(
              409,
              `Insufficient tickets for ${availability.Name}. Requested: ${ticket.quantity}, Available: ${availability.Tickets_Available}`
            )
          );
        }

        totalAmount += ticketType.Price * ticket.quantity;
        ticketDetails.push({
          ticket_type_id: ticket.ticket_type_id,
          event_id: ticketType.Event_ID,
          quantity: ticket.quantity,
          price: ticketType.Price,
        });
      }

      const requestedSeatsByEvent = ticketDetails.reduce((accumulator, ticket) => {
        accumulator[ticket.event_id] = (accumulator[ticket.event_id] || 0) + ticket.quantity;
        return accumulator;
      }, {});

      // ========================================================================
      // TRANSACTION BLOCK - ACID COMPLIANCE
      // ========================================================================
      const result = await this.db.transaction(async (connection) => {
        // Step 1: Create Booking
        const bookingId = await this.bookingModel.createBooking(connection, {
          attendee_id,
          booking_date: new Date(),
          total_amount: totalAmount,
          payment_status: 'Completed',
        });

        // Step 2: Create Registrations and update Ticket_Type inventory
        const registrationIds = [];

        for (const [eventId, requestedSeats] of Object.entries(requestedSeatsByEvent)) {
          const [eventRows] = await connection.execute(
            `SELECT e.Event_ID, e.Title,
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
                    ) AS Available_Seats
             FROM Event e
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
             FOR UPDATE`,
            [eventId]
          );

          const event = eventRows[0];
          if (!event || Number(event.Available_Seats || 0) < requestedSeats) {
            throw new ConflictError('All seats are booked for this event, try next time.');
          }
        }

        for (const ticket of ticketDetails) {
          // Check availability with row lock (FOR UPDATE)
          await this.ticketTypeModel.checkAvailability(
            connection,
            ticket.ticket_type_id,
            ticket.quantity
          );

          // Create individual registration for each ticket quantity
          for (let i = 0; i < ticket.quantity; i++) {
            const registrationId = await this.registrationModel.createRegistration(
              connection,
              {
                booking_id: bookingId,
                event_id: ticket.event_id,
                ticket_type_id: ticket.ticket_type_id,
                registration_date: new Date(),
                status: 'Confirmed',
              }
            );

            registrationIds.push(registrationId);
          }

          // Decrement ticket availability after creating registrations
          // This ensures atomic operation: registration + inventory decrement
          const decrementQuery = `
            UPDATE Ticket_Type 
            SET Total_Available = Total_Available - ?,
                Updated_At = CURRENT_TIMESTAMP
            WHERE Ticket_Type_ID = ?
          `;

          await connection.execute(decrementQuery, [ticket.quantity, ticket.ticket_type_id]);

          await connection.execute(
            `UPDATE Event
             SET Reserved_Seats = Reserved_Seats + ?,
                 Updated_At = CURRENT_TIMESTAMP
             WHERE Event_ID = ?`,
            [ticket.quantity, ticket.event_id]
          );
        }

        // Step 3: Create Payment record
        const paymentId = await this.paymentModel.createPayment(connection, {
          booking_id: bookingId,
          amount: totalAmount,
          payment_date: new Date(),
          payment_method,
          payment_status: 'Completed',
        });

        // Step 4: Update booking payment status based on payment
        // (In real system, this would be updated after payment gateway confirmation)
        const updateBookingQuery = `
          UPDATE Booking 
          SET Payment_Status = 'Completed',
              Updated_At = CURRENT_TIMESTAMP
          WHERE Booking_ID = ?
        `;

        await connection.execute(updateBookingQuery, [bookingId]);

        const [attendeeRows] = await connection.execute(
          'SELECT User_ID, Email, First_Name, Last_Name FROM Attendee WHERE Attendee_ID = ? LIMIT 1',
          [attendee_id]
        );

        const attendee = attendeeRows[0] || {};
        const eventSummary = ticketDetails
          .map((ticket) => `${ticket.quantity} ticket(s) for event #${ticket.event_id}`)
          .join(', ');

        try {
          if (attendeeRows[0]?.User_ID) {
            await connection.execute(`
              INSERT INTO Notifications (User_ID, Type, Title, Message, Related_ID)
              VALUES (?, 'Booking', 'Booking confirmed', ?, ?)
            `, [
              attendeeRows[0].User_ID,
              `Your booking #${bookingId} is confirmed. Payment has been recorded by ${payment_method}. Confirmation was sent to ${attendeeRows[0].Email}.`,
              bookingId,
            ]);
          }

          if (attendee.Email) {
            await connection.execute(`
              INSERT INTO Email_Logs (Recipient_Email, Subject, Email_Type, Status, Sent_At)
              VALUES (?, ?, 'Booking_Confirmation', 'Sent', NOW())
            `, [
              attendee.Email,
              `Booking #${bookingId} confirmed for ${attendee.First_Name || 'attendee'} ${attendee.Last_Name || ''}`.trim(),
            ]);
          }
        } catch (notificationError) {
          console.warn('Booking confirmation notification skipped:', notificationError.message);
        }

        return {
          booking_id: bookingId,
          payment_id: paymentId,
          registration_ids: registrationIds,
          total_amount: totalAmount,
          tickets_count: registrationIds.length,
          attendee_email: attendee.Email || null,
          email_subject: attendee.Email ? `Booking #${bookingId} confirmed` : null,
          event_summary: eventSummary,
        };
      });

      // ========================================================================
      // SUCCESS RESPONSE
      // ========================================================================

      // Fetch complete booking details
      const bookingDetails = await this.bookingModel.getBookingWithDetails(result.booking_id);

      res.status(201).json(
        successResponse(
          201,
          {
            booking: bookingDetails,
            transaction_summary: {
              booking_id: result.booking_id,
              payment_id: result.payment_id,
              total_registrations: result.registration_ids.length,
              total_amount: result.total_amount,
              payment_status: 'Completed',
              registration_status: 'Confirmed',
              confirmation_email: result.attendee_email,
              email_subject: result.email_subject,
              event_summary: result.event_summary,
            },
          },
          'Checkout successful. Payment completed and confirmation email logged.'
        )
      );
    } catch (error) {
      // Transaction is automatically rolled back on error due to db.transaction() catch block
      console.error('Checkout transaction error:', {
        error: error.message,
        attendee_id,
        timestamp: new Date().toISOString(),
      });

      if (error instanceof ConflictError) {
        return res.status(409).json(errorResponse(409, error.message));
      }

      if (error instanceof ValidationError) {
        return res.status(400).json(errorResponse(400, error.message, error.errors));
      }

      res.status(500).json(
        errorResponse(500, error.message || 'Checkout failed. Transaction rolled back.')
      );
    }
  });

  /**
   * Get booking details with full transaction information
   * @param {object} req - Express request
   * @param {object} res - Express response
   * @route GET /api/v1/bookings/:id
   */
  getBookingDetails = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json(errorResponse(400, 'Valid booking ID is required'));
    }

    const booking = await this.bookingModel.getBookingWithDetails(parseInt(id));

    res.status(200).json(
      successResponse(200, booking, 'Booking details retrieved successfully')
    );
  });

  /**
   * Get attendee's bookings
   * @param {object} req - Express request
   * @param {object} res - Express response
   * @route GET /api/v1/bookings/attendee/:attendeeId
   */
  getAttendeeBookings = asyncHandler(async (req, res) => {
    const { attendeeId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    if (!attendeeId || isNaN(attendeeId)) {
      return res.status(400).json(errorResponse(400, 'Valid attendee ID is required'));
    }

    const offset = (page - 1) * limit;
    const bookings = await this.bookingModel.getBookingsByAttendeeId(parseInt(attendeeId));

    // Paginate results
    const paginatedBookings = bookings.slice(offset, offset + parseInt(limit));

    res.status(200).json(
      successResponse(
        200,
        {
          bookings: paginatedBookings,
          pagination: {
            total: bookings.length,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(bookings.length / limit),
          },
        },
        'Attendee bookings retrieved successfully'
      )
    );
  });

  /**
   * Update payment status (called after payment gateway confirmation)
   * @param {object} req - Express request
   * @param {object} res - Express response
   * @route PUT /api/v1/bookings/:id/payment-status
   */
  updatePaymentStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { payment_status } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json(errorResponse(400, 'Valid booking ID is required'));
    }

    if (!['Pending', 'Completed', 'Failed', 'Refunded'].includes(payment_status)) {
      return res.status(400).json(
        errorResponse(400, 'Invalid payment status. Must be: Pending, Completed, Failed, or Refunded')
      );
    }

    const booking = await this.bookingModel.updatePaymentStatus(parseInt(id), payment_status);

    res.status(200).json(
      successResponse(200, booking, `Payment status updated to ${payment_status}`)
    );
  });

  /**
   * Cancel booking (soft delete - marks registrations as cancelled)
   * @param {object} req - Express request
   * @param {object} res - Express response
   * @route POST /api/v1/bookings/:id/cancel
   */
  cancelBooking = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json(errorResponse(400, 'Valid booking ID is required'));
    }

    const bookingId = parseInt(id);

    try {
      await this.db.transaction(async (connection) => {
        // Get registrations for this booking
        const registrations = await this.registrationModel.getRegistrationsByBookingId(bookingId);

        // Mark each registration as cancelled
        for (const registration of registrations) {
          const updateQuery = `
            UPDATE Registration 
            SET Status = 'Cancelled',
                Updated_At = CURRENT_TIMESTAMP
            WHERE Registration_ID = ?
          `;

          await connection.execute(updateQuery, [registration.Registration_ID]);

          // Restore ticket availability
          const restoreQuery = `
            UPDATE Ticket_Type 
            SET Total_Available = Total_Available + 1,
                Updated_At = CURRENT_TIMESTAMP
            WHERE Ticket_Type_ID = ?
          `;

          await connection.execute(restoreQuery, [registration.Ticket_Type_ID]);

          await connection.execute(
            `UPDATE Event
             SET Reserved_Seats = GREATEST(Reserved_Seats - 1, 0),
                 Updated_At = CURRENT_TIMESTAMP
             WHERE Event_ID = ?`,
            [registration.Event_ID]
          );
        }

        // Update booking payment status to Refunded
        const updateBookingQuery = `
          UPDATE Booking 
          SET Payment_Status = 'Refunded',
              Updated_At = CURRENT_TIMESTAMP
          WHERE Booking_ID = ?
        `;

        await connection.execute(updateBookingQuery, [bookingId]);
      });

      const booking = await this.bookingModel.getBookingWithDetails(bookingId);

      res.status(200).json(
        successResponse(200, booking, 'Booking cancelled successfully. Tickets restored.')
      );
    } catch (error) {
      console.error('Cancel booking error:', error.message);
      res.status(500).json(errorResponse(500, 'Failed to cancel booking'));
    }
  });
}

module.exports = BookingCheckoutController;
