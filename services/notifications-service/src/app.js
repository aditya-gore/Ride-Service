const { initTracing } = require('@ride-service/shared/tracing');
initTracing('notifications-service');

const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { metrics } = require('@ride-service/shared');

const app = express();
app.use(express.json());
app.use(metrics.metricsMiddleware);

app.use('/health', (req, res) => res.json({ status: 'ok', service: 'notifications' }));
app.get('/metrics', metrics.metricsHandler);

module.exports = app;
