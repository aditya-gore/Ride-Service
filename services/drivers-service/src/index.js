const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const app = require('./app');
const { connectDb } = require('./db');
const { logger } = require('@ride-service/shared');

const PORT = process.env.PORT || 3003;

connectDb()
  .then(() => {
    app.listen(PORT, () => logger.info(`Drivers service listening on ${PORT}`));
  })
  .catch((err) => {
    logger.error('Failed to start', { message: err.message });
    process.exit(1);
  });
