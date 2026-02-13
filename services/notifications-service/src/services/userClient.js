const axios = require('axios');
const { config, logger } = require('@ride-service/shared');

const USERS_BASE = config.services.users;
const SECRET = config.internalApiSecret;

async function getUserById(userId) {
  if (!SECRET) {
    logger.warn('INTERNAL_API_SECRET not set; cannot fetch user for email');
    return null;
  }
  try {
    const res = await axios.get(`${USERS_BASE}/internal/users/${userId}`, {
      headers: { 'X-Internal-Secret': SECRET },
      timeout: 5000,
    });
    return res.data;
  } catch (err) {
    logger.error('Failed to fetch user for notifications', { userId, message: err.message });
    return null;
  }
}

module.exports = { getUserById };
