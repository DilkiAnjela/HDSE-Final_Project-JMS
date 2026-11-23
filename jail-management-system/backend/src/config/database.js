const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'jaildatabase',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  timezone: '+05:30'
});

// Database health check utility
async function checkDatabaseHealth() {
  try {
    const [rows] = await pool.query('SELECT 1 AS healthy');
    return { isHealthy: true, rows };
  } catch (error) {
    console.error('Database health check failed:', error.message);
    return { isHealthy: false, error: error.message };
  }
}

module.exports = pool;
module.exports.checkDatabaseHealth = checkDatabaseHealth;

