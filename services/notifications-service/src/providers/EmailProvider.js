/**
 * Strategy interface for sending email.
 * Implementations: SmtpEmailProvider (Mailpit/local), SesEmailProvider (AWS SES).
 * Keeps transport pluggable and testable, consistent with driver matching and fare strategies in Rides.
 */

class EmailProvider {
  /**
   * Send a single email.
   * @param {{ from: string, to: string, subject: string, text?: string, html?: string }} options
   * @returns {Promise<void>}
   */
  async send(options) {
    throw new Error('send() must be implemented');
  }
}

module.exports = EmailProvider;
