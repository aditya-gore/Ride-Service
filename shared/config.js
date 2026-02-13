/**
 * Shared config from environment. Each service can extend with its own env.
 */
require('dotenv').config({ path: require('path').resolve(process.cwd(), '.env') });

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'change-me-in-production',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'change-me-refresh-in-production',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
  },
  osrm: {
    baseUrl: process.env.OSRM_BASE_URL || 'https://router.project-osrm.org',
  },
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.AWS_ENDPOINT_URL || '',
    sqs: {
      notificationsQueueUrl: process.env.SQS_NOTIFICATIONS_QUEUE_URL || '',
    },
  },
  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    users: process.env.USERS_SERVICE_URL || 'http://localhost:3002',
    drivers: process.env.DRIVERS_SERVICE_URL || 'http://localhost:3003',
    rides: process.env.RIDES_SERVICE_URL || 'http://localhost:3004',
    notifications: process.env.NOTIFICATIONS_SERVICE_URL || 'http://localhost:3005',
  },
  internalApiSecret: process.env.INTERNAL_API_SECRET || '',
  email: {
    provider: process.env.EMAIL_PROVIDER || 'smtp',
    from: process.env.EMAIL_FROM || 'Ride Service <noreply@ride-service.local>',
    smtp: {
      host: process.env.SMTP_HOST || 'localhost',
      port: parseInt(process.env.SMTP_PORT || '1025', 10),
      secure: process.env.SMTP_SECURE === 'true',
    },
    ses: {
      region: process.env.AWS_REGION || 'us-east-1',
    },
  },
};
