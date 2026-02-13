/**
 * Create the notifications queue in LocalStack and print the queue URL.
 * Run after LocalStack is up: npm run localstack:init-sqs
 * Then set SQS_NOTIFICATIONS_QUEUE_URL in .env to the printed URL.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { SQSClient, CreateQueueCommand, GetQueueUrlCommand } = require('@aws-sdk/client-sqs');

const QUEUE_NAME = process.env.SQS_QUEUE_NAME || 'ride-service-notifications';
const LOCALSTACK_ENDPOINT = process.env.LOCALSTACK_ENDPOINT || 'http://localhost:4566';
const REGION = process.env.AWS_REGION || 'us-east-1';

const client = new SQSClient({
  region: REGION,
  endpoint: LOCALSTACK_ENDPOINT,
  forcePathStyle: true,
});

async function main() {
  try {
    await client.send(
      new CreateQueueCommand({
        QueueName: QUEUE_NAME,
        Attributes: {
          VisibilityTimeout: '30',
          MessageRetentionPeriod: '345600',
        },
      })
    );
  } catch (err) {
    if (err.name !== 'QueueAlreadyExists') throw err;
  }
  const res = await client.send(new GetQueueUrlCommand({ QueueName: QUEUE_NAME }));
  const url = res.QueueUrl;
  console.log('SQS queue URL (set in .env as SQS_NOTIFICATIONS_QUEUE_URL):');
  console.log(url);
}

main().catch((err) => {
  console.error('LocalStack may not be running. Start with: docker compose --profile sqs up -d');
  console.error(err.message);
  process.exit(1);
});
