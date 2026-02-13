const { initTracing } = require('@ride-service/shared/tracing');
initTracing('gateway');

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const swaggerUi = require('swagger-ui-express');
const path = require('path');
const fs = require('fs');
const yaml = require('yaml');
const { metrics } = require('@ride-service/shared');

const app = express();

const services = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  users: process.env.USERS_SERVICE_URL || 'http://localhost:3002',
  drivers: process.env.DRIVERS_SERVICE_URL || 'http://localhost:3003',
  rides: process.env.RIDES_SERVICE_URL || 'http://localhost:3004',
};

app.use(express.json());
app.use(metrics.metricsMiddleware);

const openApiPath = path.join(__dirname, 'openapi.yaml');
const openApiSpec = yaml.parse(fs.readFileSync(openApiPath, 'utf8'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { explorer: true }));

app.get('/openapi.json', (req, res) => res.json(openApiSpec));

app.use('/auth', createProxyMiddleware({ target: services.auth, changeOrigin: true }));
app.use('/users', createProxyMiddleware({ target: services.users, changeOrigin: true }));
app.use('/drivers', createProxyMiddleware({ target: services.drivers, changeOrigin: true }));
app.use('/rides', createProxyMiddleware({ target: services.rides, changeOrigin: true }));
app.use('/vehicle-types', createProxyMiddleware({ target: services.rides, changeOrigin: true }));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'api-gateway' }));
app.get('/metrics', metrics.metricsHandler);

module.exports = app;
