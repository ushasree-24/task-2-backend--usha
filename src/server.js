const app = require('./app');
const config = require('./config');
const connectDB = require('./config/db');
const { initCron } = require('./services/cron.service');

// Start backend services
const startServer = async () => {
  console.log('[Server] Initializing B2B Logistics and Inventory System...');
  
  // 1. Establish DB connection
  await connectDB();

  // 2. Initialize node-cron background scanner daemon
  initCron();

  // 3. Bind port and start Express listener
  const PORT = config.port;
  app.listen(PORT, () => {
    console.log(`[Server] Express engine running in [${config.nodeEnv}] mode on port ${PORT}`);
    console.log(`[Server] Dashboard interface available at: http://localhost:${PORT}`);
  });
};

startServer().catch(err => {
  console.error(`[Server Error] Server failed to start: ${err.message}`);
});
