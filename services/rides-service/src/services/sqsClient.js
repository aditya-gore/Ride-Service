const { SQSClient, SendMessageCommand } = require('@aws-sdk/client-sqs');
const { config, logger } = require('@ride-service/shared');

let client = null;

function getClient() {
  if (!client) {
    const opts = { region: config.aws.region };
    if (config.aws.endpoint) {
      opts.endpoint = config.aws.endpoint;
      opts.forcePathStyle = true;
    }
    client = new SQSClient(opts);
  }
  return client;
}

async function sendNotificationMessage(payload) {
  const queueUrl = config.aws.sqs.notificationsQueueUrl;
  if (!queueUrl) {
    logger.warn('SQS_NOTIFICATIONS_QUEUE_URL not set; skipping notification message');
    return;
  }
  try {
    const sqs = getClient();
    await sqs.send(
      new SendMessageCommand({
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify(payload),
        MessageAttributes: {
          type: { DataType: 'String', StringValue: payload.type || 'notification' },
        },
      })
    );
  } catch (err) {
    logger.error('Failed to send SQS message', { message: err.message });
  }
}

module.exports = { sendNotificationMessage };
