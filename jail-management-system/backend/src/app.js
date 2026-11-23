const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
require('dotenv').config();

const { sessionMiddleware } = require('./config/session');
const { csrfProtection, isOriginAllowed } = require('./middleware/csrfProtection');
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

// Centralized Error Handling
app.use(errorHandler);

module.exports = app;
