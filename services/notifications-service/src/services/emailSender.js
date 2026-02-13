/**
 * Email sender that delegates to the configured EmailProvider (Strategy).
 * Single place to get "from" and to choose provider from config.
 */
const { config, logger } = require('@ride-service/shared');
const SmtpEmailProvider = require('../providers/SmtpEmailProvider');
const SesEmailProvider = require('../providers/SesEmailProvider');

let _instance = null;

function getEmailSender() {
  if (!_instance) {
    const providerName = (config.email.provider || 'smtp').toLowerCase();
    _instance = providerName === 'ses' ? new SesEmailProvider() : new SmtpEmailProvider();
  }
  return _instance;
}

async function sendEmail({ to, subject, text, html }) {
  const from = config.email.from;
  try {
    await getEmailSender().send({ from, to, subject, text, html });
  } catch (err) {
    logger.error('Email send failed', { to, subject, message: err.message });
    throw err;
  }
}

module.exports = { sendEmail, getEmailSender };
