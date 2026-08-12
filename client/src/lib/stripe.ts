import { loadStripe } from '@stripe/stripe-js';

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

// Loaded once and reused — loadStripe() is meant to be called a single time per app.
// If the key isn't configured, stripePromise resolves to null and the payment form
// shows a clear "not configured" message instead of crashing.
export const stripePromise = publishableKey ? loadStripe(publishableKey) : Promise.resolve(null);
