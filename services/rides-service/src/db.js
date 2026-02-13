const mongoose = require('mongoose');
const { config, logger } = require('@ride-service/shared');

const RIDES_DB_NAME = 'rides_db';
const uri = config.mongodb.uri.replace(/\/?$/, `/${RIDES_DB_NAME}`);

async function connectDb() {
  await mongoose.connect(uri);
  logger.info('Rides DB connected', { db: RIDES_DB_NAME });
}

module.exports = { connectDb };
