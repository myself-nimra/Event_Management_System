/**
 * Attendee Controller
 * Handles attendee portal features
 */

const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler } = require('../utils/errors');

let feedbacks = [];

class AttendeeController {
  constructor(db) {
    this.db = db;
  }

  /**
   * Register attendee
   * @route POST /api/v1/attendees
   */
  registerAttendee = asyncHandler(async (req, res) => {
    const { first_name, last_name, email, phone } = req.body;

    if (!first_name || !email) {
      return res.status(400).json(
        errorResponse(400, 'First name and email are required')
      );
    }

    const existingRows = await this.db.query(
      'SELECT * FROM Attendee WHERE Email = ? LIMIT 1',
      [email]
    );

    if (existingRows.length > 0) {
      return res.status(200).json(
        successResponse(200, existingRows[0], 'Attendee already registered')
      );
    }

    const result = await this.db.query(
      `INSERT INTO Attendee (First_Name, Last_Name, Email, Phone, Registration_Date)
       VALUES (?, ?, ?, ?, NOW())`,
      [first_name, last_name || null, email, phone || null]
    );

    const newAttendeeRows = await this.db.query(
      'SELECT * FROM Attendee WHERE Attendee_ID = ?',
      [result.insertId]
    );

    res.status(201).json(
      successResponse(201, newAttendeeRows[0], 'Attendee registered successfully')
    );
  });

  /**
   * Get attendee by ID
   * @route GET /api/v1/attendees/:id
   */
  getAttendeeById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const attendees = await this.db.query(
      'SELECT * FROM Attendee WHERE Attendee_ID = ? LIMIT 1',
      [id]
    );

    if (attendees.length === 0) {
      return res.status(404).json(
        errorResponse(404, `Attendee with ID ${id} not found`)
      );
    }

    res.status(200).json(
      successResponse(200, attendees[0], 'Attendee retrieved successfully')
    );
  });

  /**
   * Update attendee
   * @route PUT /api/v1/attendees/:id
   */
  updateAttendee = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const attendeeRows = await this.db.query(
      'SELECT * FROM Attendee WHERE Attendee_ID = ? LIMIT 1',
      [id]
    );

    if (attendeeRows.length === 0) {
      return res.status(404).json(
        errorResponse(404, `Attendee with ID ${id} not found`)
      );
    }

    const fields = [];
    const values = [];
    const allowedFields = {
      first_name: 'First_Name',
      last_name: 'Last_Name',
      email: 'Email',
      phone: 'Phone',
    };

    for (const [key, column] of Object.entries(allowedFields)) {
      if (req.body[key] !== undefined) {
        fields.push(`${column} = ?`);
        values.push(req.body[key]);
      }
    }

    if (fields.length > 0) {
      values.push(id);
      await this.db.query(
        `UPDATE Attendee SET ${fields.join(', ')}, Updated_At = CURRENT_TIMESTAMP WHERE Attendee_ID = ?`,
        values
      );
    }

    const updatedRows = await this.db.query(
      'SELECT * FROM Attendee WHERE Attendee_ID = ?',
      [id]
    );

    res.status(200).json(
      successResponse(200, updatedRows[0], 'Attendee updated successfully')
    );
  });

  /**
   * Submit feedback/review for event
   * @route POST /api/v1/feedback
   */
  submitFeedback = asyncHandler(async (req, res) => {
    const { event_id, attendee_id, rating, comments } = req.body;

    if (!event_id || !attendee_id || !rating) {
      return res.status(400).json(
        errorResponse(400, 'Event ID, attendee ID, and rating are required')
      );
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json(
        errorResponse(400, 'Rating must be between 1 and 5')
      );
    }

    // Check if attendee already reviewed this event
    const existingFeedback = feedbacks.find(
      f => f.Event_ID === event_id && f.Attendee_ID === attendee_id
    );

    if (existingFeedback) {
      return res.status(409).json(
        errorResponse(409, 'You have already reviewed this event')
      );
    }

    const newFeedback = {
      Feedback_ID: feedbacks.length + 1,
      Event_ID: parseInt(event_id),
      Attendee_ID: parseInt(attendee_id),
      Rating: parseInt(rating),
      Comments: comments || '',
      Submission_Date: new Date().toISOString(),
    };

    feedbacks.push(newFeedback);

    res.status(201).json(
      successResponse(201, newFeedback, 'Feedback submitted successfully')
    );
  });

  /**
   * Get feedback for an event
   * @route GET /api/v1/feedback/event/:eventId
   */
  getEventFeedback = asyncHandler(async (req, res) => {
    const { eventId } = req.params;

    const eventFeedbacks = feedbacks.filter(f => f.Event_ID === parseInt(eventId));

    // Calculate average rating
    const averageRating =
      eventFeedbacks.length > 0
        ? (eventFeedbacks.reduce((sum, f) => sum + f.Rating, 0) / eventFeedbacks.length).toFixed(1)
        : 0;

    res.status(200).json(
      successResponse(200, {
        feedbacks: eventFeedbacks,
        total_reviews: eventFeedbacks.length,
        average_rating: parseFloat(averageRating),
      })
    );
  });

  /**
   * Get attendee's feedback
   * @route GET /api/v1/attendees/:id/feedback
   */
  getAttendeeeFeedback = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const attendeeFeedbacks = feedbacks.filter(f => f.Attendee_ID === parseInt(id));

    res.status(200).json(
      successResponse(200, attendeeFeedbacks, 'Feedbacks retrieved successfully')
    );
  });
}

module.exports = AttendeeController;
