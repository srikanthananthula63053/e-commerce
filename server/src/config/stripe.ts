import Stripe from 'stripe';
import { env } from './env';

export const isStripeConfigured = Boolean(env.STRIPE_SECRET_KEY);

export const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2025-02-24.acacia' })
  : null;
