const connectDBOriginal = require('../../../b2b-database/database/db');
const config = require('./index');

const connectDB = async () => {
  await connectDBOriginal(config.mongodbUri, config.nodeEnv);
};

module.exports = connectDB;
