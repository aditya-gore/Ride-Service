const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const app = require('./app');
const { connectDb } = require('./db');
const { startSqsConsumer } = require('./sqsConsumer');
const { logger } = require('@ride-service/shared');

const PORT = process.env.PORT || 3005;

connectDb()
  .then(() => {
    app.listen(PORT, () => logger.info(`Notifications service listening on ${PORT}`));
    startSqsConsumer();
  })
  .catch((err) => {
    logger.error('Failed to start', { message: err.message });
    process.exit(1);
  });
