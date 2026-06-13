/**
 * API Service Utility
 * Centralized API calls to backend
 */

import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Error handling interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'An error occurred';
    console.error('API Error:', message);
    return Promise.reject(error);
  }
);

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Authentication API calls
 */
export const authAPI = {
  /**
   * User signup/registration
   */
  signup: (userData) => {
    return apiClient.post('/auth/signup', userData);
  },

  /**
   * User login
   */
  login: (email, password, remember = true) => {
    return apiClient.post('/auth/login', { email, password, remember });
  },

  /**
   * Get current user info
   */
  getCurrentUser: () => {
    return apiClient.get('/auth/me');
  },

  /**
   * User logout
   */
  logout: () => {
    return apiClient.post('/auth/logout');
  },

  updateProfile: (profileData) => {
    return apiClient.put('/auth/profile', profileData);
  },

  changePassword: (passwordData) => {
    return apiClient.post('/auth/change-password', passwordData);
  },

  forgotPassword: (email) => {
    return apiClient.post('/auth/forgot-password', { email });
  },

  resetPassword: (token, newPassword) => {
    return apiClient.post('/auth/reset-password', { token, new_password: newPassword });
  },
};

/**
 * Event API calls
 */
export const eventAPI = {
  /**
   * Get all events with optional filters
   */
  getEvents: (filters = {}) => {
    return apiClient.get('/events', { params: filters });
  },

  /**
   * Get event details
   */
  getEventById: (eventId) => {
    return apiClient.get(`/events/${eventId}`);
  },

  /**
   * Get events by category
   */
  getEventsByCategory: (categoryId) => {
    return apiClient.get('/events', { params: { category_id: categoryId } });
  },

  /**
   * Get events by city/venue
   */
  getEventsByCity: (city) => {
    return apiClient.get('/events', { params: { city } });
  },

  /**
   * Search events by title
   */
  searchEvents: (query) => {
    return apiClient.get('/events', { params: { search: query } });
  },

  createEvent: (eventData) => {
    return apiClient.post('/events', eventData);
  },

  updateEvent: (eventId, eventData) => {
    return apiClient.put(`/events/${eventId}`, eventData);
  },

  deleteEvent: (eventId) => {
    return apiClient.delete(`/events/${eventId}`);
  },
};

/**
 * Ticket API calls
 */
export const ticketAPI = {
  /**
   * Get ticket availability for an event
   */
  getTicketAvailability: (eventId) => {
    return apiClient.get(`/tickets/event/${eventId}/availability`);
  },

  /**
   * Get specific ticket type details
   */
  getTicketType: (ticketTypeId) => {
    return apiClient.get(`/tickets/${ticketTypeId}`);
  },
};

/**
 * Attendee API calls
 */
export const attendeeAPI = {
  /**
   * Create or register attendee
   */
  registerAttendee: (attendeeData) => {
    return apiClient.post('/attendees', attendeeData);
  },

  /**
   * Get attendee details
   */
  getAttendeeById: (attendeeId) => {
    return apiClient.get(`/attendees/${attendeeId}`);
  },

  /**
   * Update attendee profile
   */
  updateAttendee: (attendeeId, attendeeData) => {
    return apiClient.put(`/attendees/${attendeeId}`, attendeeData);
  },
};

/**
 * Booking API calls - CORE CHECKOUT TRANSACTION
 */
export const bookingAPI = {
  /**
   * MAIN CHECKOUT ENDPOINT - Transactional operation
   * Creates Booking → Registration → Payment in single ACID transaction
   * 
   * Request payload:
   * {
   *   "attendee_id": 1,
   *   "tickets": [
   *     { "ticket_type_id": 1, "quantity": 2 },
   *     { "ticket_type_id": 2, "quantity": 1 }
   *   ],
   *   "payment_method": "Credit Card"
   * }
   */
  checkout: (checkoutData) => {
    return apiClient.post('/bookings/checkout', checkoutData);
  },

  /**
   * Get booking details with registrations and payments
   */
  getBookingById: (bookingId) => {
    return apiClient.get(`/bookings/${bookingId}`);
  },

  /**
   * Get all bookings for an attendee
   */
  getAttendeeBookings: (attendeeId, pagination = {}) => {
    return apiClient.get(`/bookings/attendee/${attendeeId}`, { params: pagination });
  },

  /**
   * Update payment status (after payment gateway confirmation)
   */
  updatePaymentStatus: (bookingId, paymentStatus) => {
    return apiClient.put(`/bookings/${bookingId}/payment-status`, {
      payment_status: paymentStatus,
    });
  },

  /**
   * Cancel booking and restore tickets
   */
  cancelBooking: (bookingId, reason = 'Cancelled by attendee') => {
    return apiClient.post(`/user/bookings/${bookingId}/cancel`, { reason });
  },
};

/**
 * Registration API calls
 */
export const registrationAPI = {
  /**
   * Get registrations for an event
   */
  getEventRegistrations: (eventId) => {
    return apiClient.get(`/registrations/event/${eventId}`);
  },

  /**
   * Get attendee registrations for an event
   */
  getAttendeeEventRegistrations: (attendeeId, eventId) => {
    return apiClient.get(`/registrations/attendee/${attendeeId}/event/${eventId}`);
  },
};

/**
 * Category API calls
 */
export const categoryAPI = {
  /**
   * Get all event categories
   */
  getAllCategories: () => {
    return apiClient.get('/categories');
  },
};

/**
 * Venue API calls
 */
export const venueAPI = {
  /**
   * Get all venues
   */
  getAllVenues: () => {
    return apiClient.get('/venues');
  },

  /**
   * Get venue by ID
   */
  getVenueById: (venueId) => {
    return apiClient.get(`/venues/${venueId}`);
  },

  /**
   * Get venues by city
   */
  getVenuesByCity: (city) => {
    return apiClient.get('/venues', { params: { city } });
  },
};

/**
 * Feedback API calls
 */
export const feedbackAPI = {
  /**
   * Submit event feedback/review
   */
  submitFeedback: (feedbackData) => {
    return apiClient.post('/feedback', feedbackData);
  },

  /**
   * Get event reviews
   */
  getEventFeedback: (eventId) => {
    return apiClient.get(`/feedback/event/${eventId}`);
  },
};

/**
 * Admin API calls
 */
export const adminAPI = {
  getDashboardStats: () => apiClient.get('/admin/dashboard/stats'),
  getUsers: (filters = {}) => apiClient.get('/admin/users', { params: filters }),
  toggleUserStatus: (userId, isActive) => (
    apiClient.put(`/admin/users/${userId}/toggle-status`, { is_active: isActive })
  ),
  deleteUser: (userId) => apiClient.delete(`/admin/users/${userId}`),
  getBookings: (filters = {}) => apiClient.get('/admin/bookings', { params: filters }),
  getEventBookingDetails: (eventId) => apiClient.get(`/admin/events/${eventId}/bookings`),
  getPaymentReports: (filters = {}) => apiClient.get('/admin/reports/payments', { params: filters }),
  getEventRevenueReport: () => apiClient.get('/admin/reports/event-revenue'),
  getFeedback: (filters = {}) => apiClient.get('/admin/feedback', { params: filters }),
  getContactMessages: (status = 'New') => apiClient.get('/admin/contact-messages', { params: { status } }),
  replyToContact: (messageId, reply) => apiClient.post(`/admin/contact-messages/${messageId}/reply`, { reply }),
};

/**
 * Current user API calls
 */
export const userAPI = {
  getDashboard: () => apiClient.get('/user/dashboard'),
  cancelBooking: (bookingId, reason) => apiClient.post(`/user/bookings/${bookingId}/cancel`, { reason }),
  getNotifications: () => apiClient.get('/public/notifications'),
  markNotificationRead: (notificationId) => apiClient.patch(`/public/notifications/${notificationId}/read`),
};

/**
 * Public content API calls
 */
export const publicAPI = {
  getFaqs: () => apiClient.get('/public/faqs'),
  getTestimonials: () => apiClient.get('/public/testimonials'),
  sendContactMessage: (messageData) => apiClient.post('/public/contact-messages', messageData),
};

/**
 * Health check
 */
export const healthAPI = {
  /**
   * Check API health
   */
  checkHealth: () => {
    return apiClient.get('/health').catch(() => ({ status: 500 }));
  },
};

export default apiClient;
