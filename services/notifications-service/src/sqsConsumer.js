const { SQSClient, ReceiveMessageCommand, DeleteMessageCommand } = require('@aws-sdk/client-sqs');
const { config, logger } = require('@ride-service/shared');
const { handleNotification } = require('./handlers/notificationHandler');

const queueUrl = config.aws.sqs.notificationsQueueUrl;
const pollIntervalMs = 5000;

function getClient() {
  const opts = { region: config.aws.region };
  if (config.aws.endpoint) {
    opts.endpoint = config.aws.endpoint;
    opts.forcePathStyle = true;
  }
  return new SQSClient(opts);
}

async function receiveAndProcess() {
  if (!queueUrl) {
    logger.warn('SQS_NOTIFICATIONS_QUEUE_URL not set; consumer idle');
    return;
  }
  const sqs = getClient();
  try {
    const result = await sqs.send(
      new ReceiveMessageCommand({
        QueueUrl: queueUrl,
        MaxNumberOfMessages: 10,
        WaitTimeSeconds: 5,
        MessageAttributeNames: ['All'],
      })
    );
    const messages = result.Messages || [];
    for (const msg of messages) {
      try {
        const body = JSON.parse(msg.Body || '{}');
        await handleNotification(body);
      } catch (err) {
        logger.error('Failed to process SQS message', { message: err.message, body: msg.Body });
      }
      try {
        await sqs.send(
          new DeleteMessageCommand({
            QueueUrl: queueUrl,
            ReceiptHandle: msg.ReceiptHandle,
          })
        );
      } catch (delErr) {
        logger.error('Failed to delete SQS message', { message: delErr.message });
      }
    }
  } catch (err) {
    logger.error('SQS receive error', { message: err.message });
  }
}

function startSqsConsumer() {
  if (!queueUrl) return;
  const poll = () => {
    receiveAndProcess().finally(() => setTimeout(poll, pollIntervalMs));
  };
  poll();
  logger.info('SQS consumer started', { queueUrl });
}

module.exports = { startSqsConsumer };
