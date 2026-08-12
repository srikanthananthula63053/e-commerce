import type { Request, Response } from 'express';
import * as paymentService from '../services/payment.service';
import { success } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';

export async function createIntent(req: Request, res: Response): Promise<void> {
  const result = await paymentService.createPaymentIntent(req.user!.id, req.body.orderId);
  res.json(success(result));
}

// Mounted with express.raw() ahead of the global JSON body parser (see app.ts) — req.body
// is a Buffer here, which Stripe's signature verification requires the exact raw bytes for.
export async function handleWebhook(req: Request, res: Response): Promise<void> {
  const signature = req.headers['stripe-signature'];
  if (typeof signature !== 'string') {
    throw new AppError(400, 'MISSING_SIGNATURE', 'Missing Stripe-Signature header');
  }

  await paymentService.handleWebhookEvent(req.body as Buffer, signature);
  res.json({ received: true });
}

export async function refund(req: Request, res: Response): Promise<void> {
  const order = await paymentService.refundOrder(req.params.id, req.body.amount);
  res.json(success({ order }));
}
