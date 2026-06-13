/**
 * Express Server Initialization
 * Main entry point for the Event Management System backend
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const db = require('./database/db');

const app = express();
const PORT = process.env.SERVER_PORT || 5000;
const HOST = process.env.SERVER_HOST || '127.0.0.1';

// =============================================================================
// MIDDLEWARE CONFIGURATION
// =============================================================================

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Request logging
app.use(morgan('combined'));

// Body parsing middleware
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Custom middleware to attach db to req
app.use((req, res, next) => {
  req.db = db;
  next();
});

// =============================================================================
// HEALTH CHECK ENDPOINT
// =============================================================================

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Event Management System API is running',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', async (req, res) => {
  try {
    const isConnected = await db.testConnection();
    res.status(isConnected ? 200 : 503).json({
      status: isConnected ? 'success' : 'failure',
      message: isConnected ? 'Database connection is healthy' : 'Database connection failed',
      database: isConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'failure',
      message: 'Database connection check failed',
      error: error.message,
    });
  }
});

// =============================================================================
// API ROUTES
// =============================================================================

const apiPrefix = process.env.API_PREFIX || '/api/v1';

// Authentication routes
const initAuthRoutes = require('./routes/auth');
app.use(`${apiPrefix}/auth`, initAuthRoutes(db));

// Event routes
const initEventRoutes = require('./routes/events');
app.use(`${apiPrefix}/events`, initEventRoutes(db));

// Category routes
const initCategoryRoutes = require('./routes/categories');
app.use(`${apiPrefix}/categories`, initCategoryRoutes(db));

// Venue routes
const initVenueRoutes = require('./routes/venues');
app.use(`${apiPrefix}/venues`, initVenueRoutes(db));

// Ticket routes
const initTicketRoutes = require('./routes/tickets');
app.use(`${apiPrefix}/tickets`, initTicketRoutes(db));

// Attendee routes
const initAttendeeRoutes = require('./routes/attendees');
app.use(`${apiPrefix}/attendees`, initAttendeeRoutes(db));

// Feedback routes
const initFeedbackRoutes = require('./routes/feedback');
app.use(`${apiPrefix}/feedback`, initFeedbackRoutes(db));

// Booking routes (with transaction support)
const initBookingRoutes = require('./routes/bookings');
app.use(`${apiPrefix}/bookings`, initBookingRoutes(db));

// Admin management routes
const initAdminRoutes = require('./routes/admin');
app.use(`${apiPrefix}/admin`, initAdminRoutes(db));

// User dashboard routes
const initUserRoutes = require('./routes/user');
app.use(`${apiPrefix}/user`, initUserRoutes(db));

// Public content routes
const initPublicRoutes = require('./routes/public');
app.use(`${apiPrefix}/public`, initPublicRoutes(db));

// =============================================================================
// ERROR HANDLING MIDDLEWARE
// =============================================================================

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    timestamp: new Date().toISOString(),
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(status).json({
    status: 'error',
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    timestamp: new Date().toISOString(),
  });
});

// =============================================================================
// SERVER STARTUP
// =============================================================================

const startServer = async () => {
  try {
    // Test database connection
    console.log('Testing database connection...');
    const isConnected = await db.testConnection();

    if (!isConnected) {
      throw new Error('Failed to connect to database');
    }

    console.log('✅ Database connection successful');
    console.log(`Database: ${process.env.DB_NAME}`);
    console.log(`Host: ${process.env.DB_HOST}:${process.env.DB_PORT}`);

    // Start Express server
    app.listen(PORT, HOST, () => {
      console.log(`\n${'='.repeat(60)}`);
      console.log('🚀 Event Management System Backend');
      console.log(`${'='.repeat(60)}`);
      console.log(`✅ Server is running on http://${HOST}:${PORT}`);
      console.log(`✅ Health check: http://${HOST}:${PORT}/health`);
      console.log(`✅ API prefix: ${process.env.API_PREFIX}`);
      console.log(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`${'='.repeat(60)}\n`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await db.closePool();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  await db.closePool();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;
