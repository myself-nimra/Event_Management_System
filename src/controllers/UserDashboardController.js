/**
 * User Dashboard Controller
 * Current-user profile, booking history, payments, and cancellations
 */

const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler } = require('../utils/errors');

class UserDashboardController {
  constructor(db) {
    this.db = db;
  }

  getDashboard = asyncHandler(async (req, res) => {
    const userId = req.user.user_id;

    const attendeeRows = await this.db.query(
      'SELECT Attendee_ID FROM Attendee WHERE User_ID = ? OR Email = ? LIMIT 1',
      [userId, req.user.email]
    );
    const attendeeId = attendeeRows[0]?.Attendee_ID || null;

    const bookings = attendeeId ? await this.db.query(`
      SELECT
        b.Booking_ID,
        b.Booking_Date,
        b.Total_Amount,
        b.Payment_Status,
        COUNT(r.Registration_ID) AS Tickets_Count,
        GROUP_CONCAT(DISTINCT e.Title ORDER BY e.Start_Date SEPARATOR ', ') AS Event_Titles,
        MIN(e.Start_Date) AS Next_Event_Date,
        GROUP_CONCAT(DISTINCT tt.Name ORDER BY tt.Name SEPARATOR ', ') AS Ticket_Types
      FROM Booking b
      LEFT JOIN Registration r ON b.Booking_ID = r.Booking_ID
      LEFT JOIN Event e ON r.Event_ID = e.Event_ID
      LEFT JOIN Ticket_Type tt ON r.Ticket_Type_ID = tt.Ticket_Type_ID
      WHERE b.Attendee_ID = ?
      GROUP BY b.Booking_ID
      ORDER BY b.Booking_Date DESC
      LIMIT 20
    `, [attendeeId]) : [];

    const payments = attendeeId ? await this.db.query(`
      SELECT p.Payment_ID, p.Booking_ID, p.Amount, p.Payment_Date, p.Payment_Method, p.Payment_Status
      FROM Payment p
      INNER JOIN Booking b ON p.Booking_ID = b.Booking_ID
      WHERE b.Attendee_ID = ?
      ORDER BY p.Payment_Date DESC
      LIMIT 20
    `, [attendeeId]) : [];

    let cancellations = [];
    if (attendeeId) {
      try {
        cancellations = await this.db.query(`
          SELECT bc.Cancellation_ID, bc.Booking_ID, bc.Cancellation_Reason, bc.Refund_Amount,
                 bc.Refund_Status, bc.Cancellation_Date
          FROM Booking_Cancellations bc
          INNER JOIN Booking b ON bc.Booking_ID = b.Booking_ID
          WHERE b.Attendee_ID = ?
          ORDER BY bc.Cancellation_Date DESC
          LIMIT 20
        `, [attendeeId]);
      } catch (error) {
        console.warn('Booking cancellations table unavailable:', error.message);
      }
    }

    const totals = {
      bookings: bookings.length,
      tickets: bookings.reduce((sum, item) => sum + Number(item.Tickets_Count || 0), 0),
      paid: payments
        .filter((item) => item.Payment_Status === 'Completed' || item.Payment_Status === 'Pending')
        .reduce((sum, item) => sum + Number(item.Amount || 0), 0),
      cancellations: cancellations.length,
    };

    res.status(200).json(
      successResponse(200, { attendee_id: attendeeId, totals, bookings, payments, cancellations }, 'Dashboard loaded')
    );
  });

  cancelBooking = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || reason.trim().length < 5) {
      return res.status(400).json(errorResponse(400, 'Cancellation reason is required'));
    }

    await this.db.transaction(async (connection) => {
      const [bookings] = await connection.execute(`
        SELECT b.Booking_ID, b.Total_Amount
        FROM Booking b
        INNER JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
        WHERE b.Booking_ID = ? AND (a.User_ID = ? OR a.Email = ?)
        LIMIT 1
      `, [id, req.user.user_id, req.user.email]);

      if (bookings.length === 0) {
        throw new Error('Booking not found for current user');
      }

      const [registrations] = await connection.execute(
        'SELECT Registration_ID, Ticket_Type_ID, Event_ID FROM Registration WHERE Booking_ID = ? AND Status <> ?',
        [id, 'Cancelled']
      );

      for (const registration of registrations) {
        await connection.execute(
          'UPDATE Registration SET Status = ?, Updated_At = CURRENT_TIMESTAMP WHERE Registration_ID = ?',
          ['Cancelled', registration.Registration_ID]
        );
        await connection.execute(
          'UPDATE Ticket_Type SET Total_Available = Total_Available + 1, Updated_At = CURRENT_TIMESTAMP WHERE Ticket_Type_ID = ?',
          [registration.Ticket_Type_ID]
        );
        await connection.execute(
          'UPDATE Event SET Reserved_Seats = GREATEST(Reserved_Seats - 1, 0), Updated_At = CURRENT_TIMESTAMP WHERE Event_ID = ?',
          [registration.Event_ID]
        );
      }

      await connection.execute(
        'UPDATE Booking SET Payment_Status = ?, Updated_At = CURRENT_TIMESTAMP WHERE Booking_ID = ?',
        ['Refunded', id]
      );

      try {
        await connection.execute(`
          INSERT INTO Booking_Cancellations (Booking_ID, Cancelled_By, Cancellation_Reason, Refund_Amount, Refund_Status)
          VALUES (?, ?, ?, ?, ?)
        `, [id, req.user.user_id, reason.trim(), bookings[0].Total_Amount, 'Pending']);
      } catch (error) {
        console.warn('Booking cancellation log skipped:', error.message);
      }

      try {
        await connection.execute(`
          INSERT INTO Notifications (User_ID, Type, Title, Message, Related_ID)
          VALUES (?, 'Cancellation', 'Booking cancellation submitted', 'Your cancellation request is recorded and refund is pending review.', ?)
        `, [req.user.user_id, id]);
      } catch (error) {
        console.warn('Cancellation notification skipped:', error.message);
      }
    });

    res.status(200).json(successResponse(200, null, 'Booking cancelled successfully'));
  });
}

module.exports = UserDashboardController;
