const mongoose = require('mongoose');
const { config, logger } = require('@ride-service/shared');

const DRIVERS_DB_NAME = 'drivers_db';
const uri = config.mongodb.uri.replace(/\/?$/, `/${DRIVERS_DB_NAME}`);

async function connectDb() {
  await mongoose.connect(uri);
  logger.info('Drivers DB connected', { db: DRIVERS_DB_NAME });
}

module.exports = { connectDb };
