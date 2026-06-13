const app = require('../src/app');
const connectDB = require('../src/config/db');

// Establish Database Connection for the serverless container instance
connectDB();

// Export Express application as the request handler for Vercel
module.exports = app;
