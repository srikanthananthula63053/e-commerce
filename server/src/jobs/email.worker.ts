import { Worker, type Job } from 'bullmq';
import { redisConnection } from '../config/redis';
import { logger } from '../config/logger';
import { EMAIL_QUEUE_NAME, type EmailJob } from './email.queue';

// No email provider is configured (see server/.env.example) — "sending" an email means
// logging what would have been sent. Swap this function for a real provider (SES,
// SendGrid, Resend, ...) when one is available; the queue/worker plumbing around it
// doesn't need to change.
async function sendEmail(job: EmailJob): Promise<void> {
  switch (job.type) {
    case 'order-confirmation':
      logger.info(
        { to: job.to, orderId: job.orderId, total: job.total },
        `[email:dev-log] Order confirmation for ${job.orderId} -> ${job.to}`,
      );
      break;
    case 'order-shipped':
      logger.info(
        { to: job.to, orderId: job.orderId },
        `[email:dev-log] Order shipped notice for ${job.orderId} -> ${job.to}`,
      );
      break;
  }
}

export function startEmailWorker(): Worker<EmailJob> {
  const worker = new Worker<EmailJob>(
    EMAIL_QUEUE_NAME,
    async (job: Job<EmailJob>) => {
      await sendEmail(job.data);
    },
    { connection: redisConnection },
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Email job failed');
  });

  return worker;
}
