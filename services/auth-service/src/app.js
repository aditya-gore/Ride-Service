const { initTracing } = require('@ride-service/shared/tracing');
initTracing('auth-service');

const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { logger, authMiddleware, AppError, metrics } = require('@ride-service/shared');
const authRoutes = require('./routes/auth');

const app = express();
app.use(express.json());
app.use(metrics.metricsMiddleware);

app.use('/health', (req, res) => res.json({ status: 'ok', service: 'auth' }));
app.get('/metrics', metrics.metricsHandler);
app.use('/auth', authRoutes);

app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(err.toJSON());
  }
  logger.error('Unhandled error', { message: err.message, stack: err.stack });
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
});

module.exports = app;
