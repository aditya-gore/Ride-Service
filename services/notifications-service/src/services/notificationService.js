/**
 * Orchestrates notification handling: resolve recipients (Users), build content (templates), send (EmailProvider).
 * Keeps handlers thin and aligns with the same service-layer pattern used in Auth, Users, Rides.
 */
const { logger } = require('@ride-service/shared');
const { getUserById } = require('./userClient');
const { sendEmail } = require('./emailSender');
const { getEmailContent } = require('../templates/rideEmails');

const RIDE_EVENT_TYPES = ['ride_matched', 'ride_accepted', 'ride_completed'];

async function sendRideEmailToRecipient(recipientRole, type, payload, toEmail) {
  const content = getEmailContent(type, recipientRole, payload);
  if (!content || !toEmail) return;
  await sendEmail({
    to: toEmail,
    subject: content.subject,
    html: content.html,
  });
}

async function handleRideNotification(payload) {
  const type = payload.type;
  const riderId = payload.riderId;
  const driverId = payload.driverId;

  const [rider, driver] = await Promise.all([
    riderId ? getUserById(riderId) : null,
    driverId ? getUserById(driverId) : null,
  ]);

  const sendPromises = [];
  if (rider?.email) {
    sendPromises.push(
      sendRideEmailToRecipient('rider', type, payload, rider.email).catch((err) =>
        logger.error('Failed to send rider email', { type, email: rider.email, message: err.message })
      )
    );
  }
  if (driver?.email) {
    sendPromises.push(
      sendRideEmailToRecipient('driver', type, payload, driver.email).catch((err) =>
        logger.error('Failed to send driver email', { type, email: driver.email, message: err.message })
      )
    );
  }

  await Promise.all(sendPromises);
  logger.info('Ride notification processed', { type, rideId: payload.rideId });
}

async function handle(payload) {
  const type = payload.type || 'unknown';

  if (RIDE_EVENT_TYPES.includes(type)) {
    await handleRideNotification(payload);
    return;
  }

  logger.info('Notification: unknown type', { type, payload });
}

module.exports = { handle };
