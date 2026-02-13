/**
 * Thin handler: parses SQS message and delegates to notificationService.
 * No business logic here; keeps entry point simple and testable.
 */
const { handle } = require('../services/notificationService');

async function handleNotification(payload) {
  await handle(payload);
}

module.exports = { handleNotification };
