import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis';

export const EMAIL_QUEUE_NAME = 'emails';

export interface OrderConfirmationEmailJob {
  type: 'order-confirmation';
  to: string;
  orderId: string;
  total: number;
}

export interface OrderShippedEmailJob {
  type: 'order-shipped';
  to: string;
  orderId: string;
}

export type EmailJob = OrderConfirmationEmailJob | OrderShippedEmailJob;

export const emailQueue = new Queue<EmailJob>(EMAIL_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 500 },
  },
});

export function enqueueOrderConfirmationEmail(job: Omit<OrderConfirmationEmailJob, 'type'>) {
  return emailQueue.add('order-confirmation', { type: 'order-confirmation', ...job });
}

export function enqueueOrderShippedEmail(job: Omit<OrderShippedEmailJob, 'type'>) {
  return emailQueue.add('order-shipped', { type: 'order-shipped', ...job });
}
