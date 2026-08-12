import { useEffect, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { stripePromise } from '../../lib/stripe';
import { createPaymentIntent } from './paymentsApi';

interface PaymentFormProps {
  orderId: string;
  onPaid: () => void;
}

function CheckoutForm({ onPaid }: { onPaid: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(null);

    // redirect: 'if_required' keeps the customer on this page for payment methods
    // (like cards) that don't need an off-site redirect step.
    const result = await stripe.confirmPayment({ elements, redirect: 'if_required' });

    if (result.error) {
      setError(result.error.message ?? 'Payment failed');
      setSubmitting(false);
      return;
    }

    // Confirmed client-side — the order flips to PAID once Stripe's webhook lands
    // (that's the source of truth, not this client-side result), so the caller polls.
    onPaid();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <PaymentElement />
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={!stripe || submitting}
        className="w-full rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-700 disabled:opacity-50"
      >
        {submitting ? 'Processing…' : 'Pay now'}
      </button>
    </form>
  );
}

export function PaymentForm({ orderId, onPaid }: PaymentFormProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    createPaymentIntent(orderId)
      .then(({ clientSecret }) => {
        if (!cancelled) setClientSecret(clientSecret);
      })
      .catch(() => {
        if (!cancelled) setError('Payments are not available right now.');
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (error) {
    return <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>;
  }

  if (!clientSecret) {
    return <p className="text-sm text-slate-500">Preparing payment…</p>;
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CheckoutForm onPaid={onPaid} />
    </Elements>
  );
}
