/**
 * Public Controller
 * Handles content pages, contact messages, testimonials, and notifications
 */

const { successResponse, errorResponse } = require('../utils/response');
const { asyncHandler } = require('../utils/errors');

class PublicController {
  constructor(db) {
    this.db = db;
  }

  getFaqs = asyncHandler(async (req, res) => {
    let faqs = [];
    try {
      faqs = await this.db.query(`
        SELECT FAQ_ID, Question, Answer, Category
        FROM FAQ
        WHERE Is_Active = TRUE
        ORDER BY Display_Order ASC, FAQ_ID ASC
      `);
    } catch (error) {
      console.warn('FAQ table unavailable:', error.message);
    }

    res.status(200).json(successResponse(200, faqs, 'FAQs retrieved successfully'));
  });

  getTestimonials = asyncHandler(async (req, res) => {
    let testimonials = [];
    try {
      testimonials = await this.db.query(`
        SELECT Testimonial_ID, Name, Position, Company, Testimonial_Text, Rating, Image_Path
        FROM Testimonials
        WHERE Is_Approved = TRUE
        ORDER BY Is_Featured DESC, Created_At DESC
        LIMIT 12
      `);
    } catch (error) {
      console.warn('Testimonials table unavailable:', error.message);
    }

    res.status(200).json(successResponse(200, testimonials, 'Testimonials retrieved successfully'));
  });

  createContactMessage = asyncHandler(async (req, res) => {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json(
        errorResponse(400, 'Name, email, subject, and message are required')
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json(errorResponse(400, 'Invalid email format'));
    }

    let result = { insertId: null };
    try {
      result = await this.db.query(`
        INSERT INTO Contact_Messages (Name, Email, Phone, Subject, Message)
        VALUES (?, ?, ?, ?, ?)
      `, [name, email, phone || null, subject, message]);
    } catch (error) {
      console.warn('Contact messages table unavailable:', error.message);
    }

    res.status(201).json(
      successResponse(201, { message_id: result.insertId }, 'Message sent successfully')
    );
  });

  getNotifications = asyncHandler(async (req, res) => {
    let notifications = [];
    try {
      notifications = await this.db.query(`
        SELECT Notification_ID, Type, Title, Message, Related_ID, Is_Read, Created_At
        FROM Notifications
        WHERE User_ID = ?
        ORDER BY Created_At DESC
        LIMIT 50
      `, [req.user.user_id]);
    } catch (error) {
      console.warn('Notifications table unavailable:', error.message);
    }

    res.status(200).json(successResponse(200, notifications, 'Notifications retrieved successfully'));
  });

  markNotificationRead = asyncHandler(async (req, res) => {
    try {
      await this.db.query(`
        UPDATE Notifications
        SET Is_Read = TRUE
        WHERE Notification_ID = ? AND User_ID = ?
      `, [req.params.id, req.user.user_id]);
    } catch (error) {
      console.warn('Notifications table unavailable:', error.message);
    }

    res.status(200).json(successResponse(200, null, 'Notification marked as read'));
  });
}

module.exports = PublicController;
