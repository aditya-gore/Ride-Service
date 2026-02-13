const mongoose = require('mongoose');
const { config, logger } = require('@ride-service/shared');

const AUTH_DB_NAME = 'auth_db';
const uri = config.mongodb.uri.replace(/\/?$/, `/${AUTH_DB_NAME}`);

async function connectDb() {
  await mongoose.connect(uri);
  logger.info('Auth DB connected', { db: AUTH_DB_NAME });
}

module.exports = { connectDb };
