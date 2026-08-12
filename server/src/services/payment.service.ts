import Stripe from 'stripe';
import { stripe, isStripeConfigured } from '../config/stripe';
import { env } from '../config/env';
import * as paymentRepository from '../repositories/payment.repository';
import * as orderRepository from '../repositories/order.repository';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

function requireStripe(): Stripe {
  if (!stripe || !isStripeConfigured) {
    throw new AppError(
      503,
      'PAYMENTS_NOT_CONFIGURED',
      'Payments are not configured on this server. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.',
    );
  }
  return stripe;
}

const PAYABLE_STATUSES = ['PENDING'] as const;

export async function createPaymentIntent(userId: string, orderId: string) {
  const client = requireStripe();

  const order = await orderRepository.findById(orderId);
  if (!order || order.userId !== userId) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'No order with that id');
  }
  if (!PAYABLE_STATUSES.includes(order.status as (typeof PAYABLE_STATUSES)[number])) {
    throw new AppError(
      409,
      'ORDER_NOT_PAYABLE',
      `An order with status ${order.status} cannot be paid`,
    );
  }

  const amountInCents = Math.round(Number(order.total) * 100);
  const existingPayment = await paymentRepository.findByOrderId(orderId);

  // Reuse a still-usable existing PaymentIntent rather than minting a new one on every
  // checkout-page revisit (Stripe's own recommended pattern — avoids orphaned intents).
  if (existingPayment && existingPayment.status === 'PENDING') {
    const existingIntent = await client.paymentIntents.retrieve(existingPayment.providerRef);
    if (
      existingIntent.status === 'requires_payment_method' ||
      existingIntent.status === 'requires_confirmation'
    ) {
      return { clientSecret: existingIntent.client_secret };
    }
  }

  const paymentIntent = await client.paymentIntents.create({
    amount: amountInCents,
    currency: 'usd',
    metadata: { orderId: order.id },
    automatic_payment_methods: { enabled: true },
  });

  if (existingPayment) {
    await paymentRepository.updateStatusAndRef(existingPayment.id, 'PENDING', paymentIntent.id);
  } else {
    await paymentRepository.create({
      orderId,
      provider: 'stripe',
      providerRef: paymentIntent.id,
      status: 'PENDING',
      amount: Number(order.total),
    });
  }

  return { clientSecret: paymentIntent.client_secret };
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  const orderId = paymentIntent.metadata.orderId;
  if (!orderId) {
    logger.warn(
      { paymentIntentId: paymentIntent.id },
      'PaymentIntent succeeded with no orderId metadata',
    );
    return;
  }

  const order = await orderRepository.findById(orderId);
  if (!order) {
    logger.warn(
      { orderId, paymentIntentId: paymentIntent.id },
      'PaymentIntent succeeded for unknown order',
    );
    return;
  }

  const existingPayment = await paymentRepository.findByOrderId(orderId);

  // The core idempotency guard: Stripe may redeliver the same event (or send a
  // logically-equivalent one) more than once. If we've already recorded this payment as
  // succeeded, every further transition below is a no-op — order status doesn't re-flip,
  // no duplicate side effects.
  if (existingPayment?.status === 'SUCCEEDED') {
    logger.info(
      { orderId, paymentIntentId: paymentIntent.id },
      'Payment already processed, skipping',
    );
    return;
  }

  if (existingPayment) {
    await paymentRepository.updateStatusAndRef(existingPayment.id, 'SUCCEEDED', paymentIntent.id);
  } else {
    await paymentRepository.create({
      orderId,
      provider: 'stripe',
      providerRef: paymentIntent.id,
      status: 'SUCCEEDED',
      amount: paymentIntent.amount / 100,
    });
  }

  if (order.status === 'PENDING') {
    await orderRepository.updateStatus(orderId, 'PAID');
  }
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  const orderId = paymentIntent.metadata.orderId;
  if (!orderId) return;

  const existingPayment = await paymentRepository.findByOrderId(orderId);
  if (existingPayment) {
    if (existingPayment.status === 'SUCCEEDED') return; // already succeeded — ignore a stale failure
    await paymentRepository.updateStatusAndRef(existingPayment.id, 'FAILED', paymentIntent.id);
  } else {
    await paymentRepository.create({
      orderId,
      provider: 'stripe',
      providerRef: paymentIntent.id,
      status: 'FAILED',
      amount: paymentIntent.amount / 100,
    });
  }
  // Order stays PENDING — the customer can retry payment.
}

export async function handleWebhookEvent(rawBody: Buffer, signature: string): Promise<void> {
  const client = requireStripe();

  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new AppError(503, 'PAYMENTS_NOT_CONFIGURED', 'STRIPE_WEBHOOK_SECRET is not set');
  }

  let event: Stripe.Event;
  try {
    event = client.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    throw new AppError(
      400,
      'INVALID_WEBHOOK_SIGNATURE',
      `Webhook signature verification failed: ${(err as Error).message}`,
    );
  }

  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentIntentSucceeded(event.data.object);
      break;
    case 'payment_intent.payment_failed':
      await handlePaymentIntentFailed(event.data.object);
      break;
    default:
      logger.info({ eventType: event.type }, 'Unhandled Stripe webhook event type');
  }
}

export async function refundOrder(orderId: string, amount?: number) {
  const client = requireStripe();

  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'No order with that id');
  }

  const payment = await paymentRepository.findByOrderId(orderId);
  if (!payment || payment.status !== 'SUCCEEDED') {
    throw new AppError(
      409,
      'ORDER_NOT_REFUNDABLE',
      'This order has no successful payment to refund',
    );
  }

  await client.refunds.create({
    payment_intent: payment.providerRef,
    ...(amount !== undefined ? { amount: Math.round(amount * 100) } : {}),
  });

  await paymentRepository.updateStatusAndRef(payment.id, 'REFUNDED');
  return orderRepository.updateStatus(orderId, 'REFUNDED');
}
