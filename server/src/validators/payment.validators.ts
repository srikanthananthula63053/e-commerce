import { z } from 'zod';

export const createPaymentIntentSchema = z.object({
  orderId: z.string().uuid('orderId must be a valid id'),
});

export const refundSchema = z.object({
  amount: z.number().positive().optional(), // omit for a full refund
});

export type CreatePaymentIntentInput = z.infer<typeof createPaymentIntentSchema>;
export type RefundInput = z.infer<typeof refundSchema>;
