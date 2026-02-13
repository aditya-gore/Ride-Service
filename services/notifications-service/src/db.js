const mongoose = require('mongoose');
const { config, logger } = require('@ride-service/shared');

const NOTIFICATIONS_DB_NAME = 'notifications_db';
const uri = config.mongodb.uri.replace(/\/?$/, `/${NOTIFICATIONS_DB_NAME}`);

async function connectDb() {
  await mongoose.connect(uri);
  logger.info('Notifications DB connected', { db: NOTIFICATIONS_DB_NAME });
}

module.exports = { connectDb };
