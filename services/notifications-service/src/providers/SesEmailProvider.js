const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
const EmailProvider = require('./EmailProvider');
const { config, logger } = require('@ride-service/shared');

class SesEmailProvider extends EmailProvider {
  constructor() {
    super();
    this._client = null;
  }

  _getClient() {
    if (!this._client) {
      this._client = new SESClient({ region: config.email.ses.region });
    }
    return this._client;
  }

  async send({ from, to, subject, text, html }) {
    const client = this._getClient();
    const bodyText = text || (html && html.replace(/<[^>]*>/g, '')) || subject;
    await client.send(
      new SendEmailCommand({
        Source: from,
        Destination: { ToAddresses: [to] },
        Message: {
          Subject: { Data: subject, Charset: 'UTF-8' },
          Body: {
            Text: { Data: bodyText, Charset: 'UTF-8' },
            Html: html ? { Data: html, Charset: 'UTF-8' } : undefined,
          },
        },
      })
    );
    logger.info('Email sent via SES', { to, subject });
  }
}

module.exports = SesEmailProvider;
