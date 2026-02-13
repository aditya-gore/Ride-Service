const mongoose = require('mongoose');
const { config, logger } = require('@ride-service/shared');

const USERS_DB_NAME = 'users_db';
const uri = config.mongodb.uri.replace(/\/?$/, `/${USERS_DB_NAME}`);

async function connectDb() {
  await mongoose.connect(uri);
  logger.info('Users DB connected', { db: USERS_DB_NAME });
}

module.exports = { connectDb };
