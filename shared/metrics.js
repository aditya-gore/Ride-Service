/**
 * Prometheus metrics: registry, default Node metrics, HTTP duration histogram,
 * middleware to record request duration, and handler for GET /metrics.
 */
const client = require('prom-client');
const Registry = client.Registry;
const collectDefaultMetrics = client.collectDefaultMetrics;
const Counter = client.Counter;
const Histogram = client.Histogram;

const register = new Registry();
collectDefaultMetrics({ register, prefix: '' });

const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

function normalizeRoute(path) {
  if (!path || path === '/') return path || '/';
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return '/';
  const normalized = segments.map((s) => {
    if (/^[a-f0-9-]{24}$/i.test(s) || /^\d+$/.test(s)) return ':id';
    return s;
  });
  return '/' + normalized.join('/');
}

function metricsMiddleware(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const route = normalizeRoute(req.path);
    const status = String(res.statusCode);
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration.observe({ method: req.method, route, status_code: status }, duration);
    httpRequestsTotal.inc({ method: req.method, route, status_code: status });
  });
  next();
}

async function metricsHandler(req, res) {
  res.setHeader('Content-Type', register.contentType);
  res.end(await register.metrics());
}

module.exports = {
  register,
  httpRequestDuration,
  httpRequestsTotal,
  metricsMiddleware,
  metricsHandler,
};
