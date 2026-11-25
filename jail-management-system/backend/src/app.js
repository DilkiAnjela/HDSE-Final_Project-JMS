const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
require('dotenv').config();

const crypto = require('crypto');
const { sessionMiddleware } = require('./config/session');
const { csrfProtection, isOriginAllowed } = require('./middleware/csrfProtection');
const { notFoundHandler } = require('./middleware/notFoundHandler');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const staffRoutes = require('./routes/staffRoutes');
const userAccountRoutes = require('./routes/userAccountRoutes');
const profileRoutes = require('./routes/profileRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const officerRoutes = require('./routes/officerRoutes');
const legalRoutes = require('./routes/legalRoutes');
const medicalRoutes = require('./routes/medicalRoutes');
const rehabilitationRoutes = require('./routes/rehabilitationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { checkDatabaseHealth } = require('./config/database');

const app = express();

// Security Headers
app.use(helmet());

// CORS configuration for credentialed frontend requests
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
  exposedHeaders: ['X-CSRF-Token']
}));

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Correlation ID & Request Tracking Middleware
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
});

// Persistent MySQL Session Middleware
app.use(sessionMiddleware);

// CSRF Protection for mutation requests
app.use(csrfProtection);

// Health Check Endpoint
app.get('/api/health', async (req, res) => {
  const dbHealth = await checkDatabaseHealth();
  return res.status(dbHealth.isHealthy ? 200 : 503).json({
    status: dbHealth.isHealthy ? 'HEALTHY' : 'UNHEALTHY',
    timestamp: new Date().toISOString(),
    database: dbHealth.isHealthy ? 'CONNECTED' : 'DISCONNECTED'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/useraccounts', userAccountRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/officer', officerRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api/medical', medicalRoutes);
app.use('/api/rehabilitation', rehabilitationRoutes);
app.use('/api/reports', reportRoutes);

// 404 Catch-All & Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
