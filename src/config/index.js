const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  port: process.env.PORT || 3000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/b2b_logistics',
  jwtSecret: process.env.JWT_SECRET || 'decode_labs_super_secret_jwt_key_2026',
  nodeEnv: process.env.NODE_ENV || 'development'
};
