const { initTracing } = require('@ride-service/shared/tracing');
initTracing('rides-service');

const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { logger, authMiddleware, requireRole, AppError, metrics } = require('@ride-service/shared');
const rideRoutes = require('./routes/rides');
const vehicleTypeRoutes = require('./routes/vehicleTypes');

const app = express();
app.use(express.json());
app.use(metrics.metricsMiddleware);

app.use('/health', (req, res) => res.json({ status: 'ok', service: 'rides' }));
app.get('/metrics', metrics.metricsHandler);
app.use('/rides', rideRoutes);
app.use('/vehicle-types', vehicleTypeRoutes);

app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(err.toJSON());
  }
  logger.error('Unhandled error', { message: err.message, stack: err.stack });
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
});

module.exports = app;
