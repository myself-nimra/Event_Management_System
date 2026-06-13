/**
 * Database Connection Pool Configuration
 * Uses mysql2/promise for connection pooling with async/await support
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

// Create connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'event_management',
  
  // Connection pool settings
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_POOL_MAX) || 20,
  queueLimit: parseInt(process.env.DB_POOL_QUEUE_LIMIT) || 100,
  idleTimeout: parseInt(process.env.DB_POOL_IDLE_TIMEOUT) || 30000,
  
  // Connection settings
  enableKeepAlive: true,
  multipleStatements: false,
  namedPlaceholders: false,
  
  // Charset and timezone
  charset: 'utf8mb4',
  timezone: '+00:00',
  
  // SSL configuration (disable for local development)
  ssl: process.env.NODE_ENV === 'production' ? 'Amazon RDS' : false,
});

/**
 * Execute a single query with connection from pool
 * @param {string} query - SQL query string
 * @param {array} values - Query parameters
 * @returns {Promise<array>} Query results
 */
async function query(query, values = []) {
  const connection = await pool.getConnection();
  try {
    const [results] = await connection.query(query, values);
    return results;
  } finally {
    connection.release();
  }
}

/**
 * Execute multiple queries within a transaction
 * @param {function} callback - Async function that receives connection for transactional queries
 * @returns {Promise<any>} Result from callback
 */
async function transaction(callback) {
  const connection = await pool.getConnection();
  try {
    // Start transaction
    await connection.beginTransaction();
    
    // Execute callback with connection
    const result = await callback(connection);
    
    // Commit transaction
    await connection.commit();
    return result;
  } catch (error) {
    // Rollback on error
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Get a connection from the pool for advanced operations
 * @returns {Promise<Connection>} MySQL connection object
 */
async function getConnection() {
  return pool.getConnection();
}

/**
 * Close the connection pool
 * @returns {Promise<void>}
 */
async function closePool() {
  return pool.end();
}

/**
 * Get pool statistics (for monitoring)
 * @returns {object} Pool statistics
 */
function getPoolStats() {
  return {
    activeConnections: pool._allConnections.length,
    idleConnections: pool._freeConnections.length,
    waitingRequests: pool._connectionQueue.length,
  };
}

/**
 * Test database connection
 * @returns {Promise<boolean>} True if connection successful
 */
async function testConnection() {
  try {
    const results = await query('SELECT 1 AS connection_test');
    return results.length > 0;
  } catch (error) {
    console.error('Database connection test failed:', error.message);
    return false;
  }
}

module.exports = {
  pool,
  query,
  transaction,
  getConnection,
  closePool,
  getPoolStats,
  testConnection,
};
