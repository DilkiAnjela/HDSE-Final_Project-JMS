const app = require('./app');
const { checkDatabaseHealth } = require('./config/database');
const { startEmailOutboxWorker } = require('./jobs/emailOutboxWorker');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  // 1. Verify MySQL connection before listening
  const health = await checkDatabaseHealth();
  if (!health.isHealthy) {
    console.error('CRITICAL: Cannot connect to MySQL database at startup:', health.error);
    process.exit(1);
  }
  console.log('Database connected successfully (MySQL).');

  // 2. Start background email outbox worker
  startEmailOutboxWorker(30000); // Check every 30 seconds

  // 3. Listen on configured port on all IPv4 network interfaces
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Jail Management System Backend running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Allowed Origin: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});