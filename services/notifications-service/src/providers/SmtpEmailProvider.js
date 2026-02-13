const nodemailer = require('nodemailer');
const EmailProvider = require('./EmailProvider');
const { config, logger } = require('@ride-service/shared');

class SmtpEmailProvider extends EmailProvider {
  constructor() {
    super();
    this._transport = null;
  }

  _getTransport() {
    if (!this._transport) {
      const { smtp } = config.email;
      this._transport = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        ignoreTLS: true,
      });
    }
    return this._transport;
  }

  async send({ from, to, subject, text, html }) {
    const transport = this._getTransport();
    await transport.sendMail({
      from,
      to,
      subject,
      text: text || (html && html.replace(/<[^>]*>/g, '')) || subject,
      html: html || undefined,
    });
    logger.info('Email sent via SMTP', { to, subject });
  }
}

module.exports = SmtpEmailProvider;
