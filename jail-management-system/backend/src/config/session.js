const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const pool = require('./database');
require('dotenv').config();

// Strict Session Secret Validation: Fail startup immediately if secret is missing or insecure
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret || typeof sessionSecret !== 'string' || sessionSecret.trim().length < 32) {
  console.error('FATAL CONFIGURATION ERROR: SESSION_SECRET must be supplied via environment configuration and be at least 32 characters in length.');
  process.exit(1);
}

const sessionStore = new MySQLStore({
  clearExpired: true,
  checkExpirationInterval: 900000, // Check expired sessions every 15 minutes
  expiration: 8 * 60 * 60 * 1000,   // 8 hours absolute expiration
  createDatabaseTable: true,
  tableName: 'sessions'
}, pool);

const sessionMiddleware = session({
  key: process.env.SESSION_COOKIE_NAME || 'jail_session',
  secret: sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true, // Refresh cookie expiration on active interaction
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000 // 8 hours
  }
});

module.exports = {
  sessionMiddleware,
  sessionStore
};
