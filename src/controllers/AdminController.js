/**
 * Admin Controller
 * Handles admin dashboard and management operations
 */

const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler } = require('../utils/errors');
const UserModel = require('../models/UserModel');
const EventModel = require('../models/EventModel');

class AdminController {
  constructor(db) {
    this.db = db;
    this.userModel = new UserModel(db);
    this.eventModel = new EventModel(db);
  }

  /**
   * Get dashboard statistics
   * @route GET /api/v1/admin/dashboard/stats
   */
  getDashboardStats = asyncHandler(async (req, res) => {
    const stats = await this.db.query('SELECT * FROM vw_dashboard_stats LIMIT 1');

    // Get recent bookings
    const recentBookings = await this.db.query(`
      SELECT 
        b.Booking_ID,
        b.Booking_Date,
        b.Total_Amount,
        b.Payment_Status,
        CONCAT(u.First_Name, ' ', COALESCE(u.Last_Name, '')) AS Customer_Name,
        COALESCE(u.Email, a.Email) AS Email,
        COALESCE(u.Phone, a.Phone) AS Phone,
        COUNT(r.Registration_ID) AS Tickets_Count
      FROM Booking b
      LEFT JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
      LEFT JOIN Users u ON a.User_ID = u.User_ID
      LEFT JOIN Registration r ON b.Booking_ID = r.Booking_ID
      GROUP BY b.Booking_ID
      ORDER BY b.Booking_Date DESC
      LIMIT 10
    `);

    // Get upcoming events
    const upcomingEvents = await this.eventModel.getUpcomingEvents(5);

    // Monthly revenue
    const monthlyRevenue = await this.db.query(`
      SELECT 
        DATE_FORMAT(Booking_Date, '%Y-%m') AS Month,
        COALESCE(SUM(Total_Amount), 0) AS Revenue
      FROM Booking
      WHERE Payment_Status = 'Completed'
        AND Booking_Date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY Month
      ORDER BY Month DESC
    `);

    res.status(200).json(
      successResponse(200, {
        statistics: stats[0] || {},
        recent_bookings: recentBookings,
        upcoming_events: upcomingEvents,
        monthly_revenue: monthlyRevenue,
      }, 'Dashboard statistics retrieved successfully')
    );
  });

  /**
   * Get all users with filters
   * @route GET /api/v1/admin/users
   */
  getAllUsers = asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, user_type, is_active, search } = req.query;
    
    const offset = (page - 1) * limit;
    
    const filters = {
      user_type,
      is_active: is_active !== undefined ? is_active === 'true' : undefined,
      search,
      limit: parseInt(limit),
      offset: parseInt(offset),
    };

    const users = await this.userModel.getAllUsers(filters);
    const totalUsers = await this.userModel.getUserCount(filters);

    res.status(200).json(
      successResponse(200, {
        users,
        pagination: {
          total: totalUsers,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(totalUsers / limit),
        },
      }, 'Users retrieved successfully')
    );
  });

  /**
   * Toggle user active status
   * @route PUT /api/v1/admin/users/:id/toggle-status
   */
  toggleUserStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { is_active } = req.body;

    await this.userModel.toggleActiveStatus(id, is_active);
    const user = await this.userModel.findById(id);

    res.status(200).json(
      successResponse(200, user, `User ${is_active ? 'activated' : 'deactivated'} successfully`)
    );
  });

  /**
   * Delete user
   * @route DELETE /api/v1/admin/users/:id
   */
  deleteUser = asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Check if user is not admin
    const user = await this.userModel.findById(id);
    if (user.User_Type === 'Admin') {
      return res.status(403).json(
        errorResponse(403, 'Cannot delete admin user')
      );
    }

    await this.userModel.deleteUser(id);

    res.status(200).json(
      successResponse(200, null, 'User deleted successfully')
    );
  });

  /**
   * Get all bookings with filters
   * @route GET /api/v1/admin/bookings
   */
  getAllBookings = asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, payment_status, search } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        b.Booking_ID,
        b.Booking_Date,
        b.Total_Amount,
        b.Payment_Status,
        COALESCE(NULLIF(CONCAT(u.First_Name, ' ', COALESCE(u.Last_Name, '')), ' '), CONCAT(a.First_Name, ' ', COALESCE(a.Last_Name, ''))) AS Customer_Name,
        COALESCE(u.Email, a.Email) AS Email,
        COALESCE(u.Phone, a.Phone) AS Phone,
        COUNT(r.Registration_ID) AS Tickets_Count,
        GROUP_CONCAT(DISTINCT e.Title SEPARATOR ', ') AS Events,
        GROUP_CONCAT(DISTINCT CONCAT(e.Title, ' (#', e.Event_ID, ')') SEPARATOR ', ') AS Event_Booking_Numbers,
        GROUP_CONCAT(DISTINCT CONCAT(a.First_Name, ' ', COALESCE(a.Last_Name, ''), ' - ', a.Email, ' - ', COALESCE(a.Phone, 'No phone')) SEPARATOR ' | ') AS Attendee_Info
      FROM Booking b
      LEFT JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
      LEFT JOIN Users u ON a.User_ID = u.User_ID
      LEFT JOIN Registration r ON b.Booking_ID = r.Booking_ID
      LEFT JOIN Event e ON r.Event_ID = e.Event_ID
      WHERE 1=1
    `;
    const params = [];

    if (payment_status) {
      query += ` AND b.Payment_Status = ?`;
      params.push(payment_status);
    }

    if (search) {
      query += ` AND (u.First_Name LIKE ? OR u.Email LIKE ? OR b.Booking_ID LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ` GROUP BY b.Booking_ID ORDER BY b.Booking_Date DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const bookings = await this.db.query(query, params);

    // Get total count
    let countQuery = `SELECT COUNT(*) as count FROM Booking WHERE 1=1`;
    const countParams = [];
    if (payment_status) {
      countQuery += ` AND Payment_Status = ?`;
      countParams.push(payment_status);
    }
    const countResult = await this.db.query(countQuery, countParams);

    res.status(200).json(
      successResponse(200, {
        bookings,
        pagination: {
          total: countResult[0].count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(countResult[0].count / limit),
        },
      }, 'Bookings retrieved successfully')
    );
  });

  getEventBookingDetails = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const eventRows = await this.db.query(`
      SELECT
        e.Event_ID,
        e.Title,
        CASE
          WHEN e.Total_Seats > 0 THEN e.Total_Seats
          WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
          ELSE 100
        END AS Total_Seats,
        COALESCE(sold.Tickets_Sold, 0) AS Booked_Seats,
        GREATEST(
          CASE
            WHEN e.Total_Seats > 0 THEN e.Total_Seats
            WHEN COALESCE(ts.Ticket_Capacity, 0) > 0 THEN COALESCE(ts.Ticket_Capacity, 0)
            ELSE 100
          END - COALESCE(sold.Tickets_Sold, 0),
          0
        ) AS Seats_Left,
        COUNT(DISTINCT b.Booking_ID) AS Booking_Count,
        COUNT(r.Registration_ID) AS Ticket_Count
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
      LEFT JOIN Registration r ON e.Event_ID = r.Event_ID AND r.Status = 'Confirmed'
      LEFT JOIN Booking b ON r.Booking_ID = b.Booking_ID
      WHERE e.Event_ID = ?
      GROUP BY e.Event_ID
    `, [id]);

    const bookings = await this.db.query(`
      SELECT
        b.Booking_ID,
        b.Booking_Date,
        b.Total_Amount,
        b.Payment_Status,
        COUNT(r.Registration_ID) AS Tickets_Count,
        GROUP_CONCAT(DISTINCT tt.Name SEPARATOR ', ') AS Ticket_Types,
        CONCAT(a.First_Name, ' ', COALESCE(a.Last_Name, '')) AS Attendee_Name,
        a.Email,
        a.Phone
      FROM Registration r
      INNER JOIN Booking b ON r.Booking_ID = b.Booking_ID
      INNER JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
      LEFT JOIN Ticket_Type tt ON r.Ticket_Type_ID = tt.Ticket_Type_ID
      WHERE r.Event_ID = ?
      GROUP BY b.Booking_ID
      ORDER BY b.Booking_Date DESC
    `, [id]);

    const attendees = await this.db.query(`
      SELECT
        a.Attendee_ID,
        CONCAT(a.First_Name, ' ', COALESCE(a.Last_Name, '')) AS Attendee_Name,
        a.Email,
        a.Phone,
        b.Booking_ID,
        b.Payment_Status,
        r.Registration_ID,
        r.Status AS Registration_Status,
        tt.Name AS Ticket_Type_Name,
        tt.Price
      FROM Registration r
      INNER JOIN Booking b ON r.Booking_ID = b.Booking_ID
      INNER JOIN Attendee a ON b.Attendee_ID = a.Attendee_ID
      LEFT JOIN Ticket_Type tt ON r.Ticket_Type_ID = tt.Ticket_Type_ID
      WHERE r.Event_ID = ?
      ORDER BY a.First_Name, a.Email
    `, [id]);

    res.status(200).json(
      successResponse(200, {
        event: eventRows[0] || null,
        bookings,
        attendees,
      }, 'Event booking details retrieved successfully')
    );
  });

  /**
   * Get payment reports
   * @route GET /api/v1/admin/reports/payments
   */
  getPaymentReports = asyncHandler(async (req, res) => {
    const { start_date, end_date, group_by = 'day' } = req.query;

    let dateFormat;
    switch (group_by) {
      case 'month':
        dateFormat = '%Y-%m';
        break;
      case 'year':
        dateFormat = '%Y';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }

    let query = `
      SELECT 
        DATE_FORMAT(Payment_Date, ?) AS Period,
        COUNT(*) AS Total_Transactions,
        SUM(Amount) AS Total_Amount,
        SUM(CASE WHEN Payment_Status = 'Completed' THEN Amount ELSE 0 END) AS Completed_Amount,
        SUM(CASE WHEN Payment_Status = 'Pending' THEN Amount ELSE 0 END) AS Pending_Amount,
        SUM(CASE WHEN Payment_Status = 'Failed' THEN Amount ELSE 0 END) AS Failed_Amount
      FROM Payment
      WHERE 1=1
    `;
    const params = [dateFormat];

    if (start_date) {
      query += ` AND Payment_Date >= ?`;
      params.push(start_date);
    }

    if (end_date) {
      query += ` AND Payment_Date <= ?`;
      params.push(end_date);
    }

    query += ` GROUP BY Period ORDER BY Period DESC`;

    const report = await this.db.query(query, params);

    res.status(200).json(
      successResponse(200, report, 'Payment report generated successfully')
    );
  });

  /**
   * Get event revenue report
   * @route GET /api/v1/admin/reports/event-revenue
   */
  getEventRevenueReport = asyncHandler(async (req, res) => {
    const report = await this.db.query('SELECT * FROM vw_event_revenue ORDER BY total_revenue DESC');

    res.status(200).json(
      successResponse(200, report, 'Event revenue report generated successfully')
    );
  });

  /**
   * Get feedback management
   * @route GET /api/v1/admin/feedback
   */
  getAllFeedback = asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, event_id, min_rating } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        f.Feedback_ID,
        f.Rating,
        f.Comments,
        f.Submission_Date,
        e.Event_ID,
        e.Title AS Event_Title,
        CONCAT(u.First_Name, ' ', COALESCE(u.Last_Name, '')) AS User_Name,
        u.Email
      FROM Feedback f
      LEFT JOIN Event e ON f.Event_ID = e.Event_ID
      LEFT JOIN Attendee a ON f.Attendee_ID = a.Attendee_ID
      LEFT JOIN Users u ON a.User_ID = u.User_ID
      WHERE 1=1
    `;
    const params = [];

    if (event_id) {
      query += ` AND f.Event_ID = ?`;
      params.push(event_id);
    }

    if (min_rating) {
      query += ` AND f.Rating >= ?`;
      params.push(min_rating);
    }

    query += ` ORDER BY f.Submission_Date DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const feedback = await this.db.query(query, params);

    res.status(200).json(
      successResponse(200, { feedback }, 'Feedback retrieved successfully')
    );
  });

  /**
   * Get contact messages
   * @route GET /api/v1/admin/contact-messages
   */
  getContactMessages = asyncHandler(async (req, res) => {
    const { status = 'New' } = req.query;

    let messages = [];
    try {
      const query = `
        SELECT 
          cm.*,
          CONCAT(u.First_Name, ' ', COALESCE(u.Last_Name, '')) AS Replied_By_Name
        FROM Contact_Messages cm
        LEFT JOIN Users u ON cm.Replied_By = u.User_ID
        WHERE cm.Status = ?
        ORDER BY cm.Created_At DESC
      `;

      messages = await this.db.query(query, [status]);
    } catch (error) {
      console.warn('Contact messages table unavailable:', error.message);
    }

    res.status(200).json(
      successResponse(200, { messages }, 'Contact messages retrieved successfully')
    );
  });

  /**
   * Reply to contact message
   * @route POST /api/v1/admin/contact-messages/:id/reply
   */
  replyToContact = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reply } = req.body;
    const userId = req.user.user_id;

    if (!reply) {
      return res.status(400).json(errorResponse(400, 'Reply text is required'));
    }

    const query = `
      UPDATE Contact_Messages 
      SET Reply = ?, Status = 'Replied', Replied_By = ?, Replied_At = NOW()
      WHERE Message_ID = ?
    `;

    try {
      await this.db.query(query, [reply, userId, id]);
    } catch (error) {
      return res.status(503).json(errorResponse(503, 'Contact message storage is not available'));
    }

    res.status(200).json(
      successResponse(200, null, 'Reply sent successfully')
    );
  });
}

module.exports = AdminController;
