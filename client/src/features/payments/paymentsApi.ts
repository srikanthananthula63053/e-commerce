import { api } from '../../lib/axios';

export async function createPaymentIntent(orderId: string): Promise<{ clientSecret: string }> {
  const res = await api.post<{ success: true; data: { clientSecret: string } }>(
    '/payments/create-intent',
    { orderId },
  );
  return res.data.data;
}
