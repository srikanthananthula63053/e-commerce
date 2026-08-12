import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ordersApi from './ordersApi';

const ORDERS_QUERY_KEY = ['orders'];
const CART_QUERY_KEY = ['cart'];

export function useOrders() {
  return useQuery({ queryKey: ORDERS_QUERY_KEY, queryFn: ordersApi.listOrders });
}

export function useOrder(id: string | undefined, options?: { pollWhilePending?: boolean }) {
  return useQuery({
    queryKey: [...ORDERS_QUERY_KEY, id],
    queryFn: () => ordersApi.getOrder(id!),
    enabled: Boolean(id),
    // Order status flips PENDING -> PAID via the Stripe webhook, asynchronously from the
    // client's own confirmPayment call — poll briefly afterward until it lands.
    refetchInterval: (query) =>
      options?.pollWhilePending && query.state.data?.status === 'PENDING' ? 1500 : false,
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.checkout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
      // Checkout clears the cart server-side — drop the stale cached cart too.
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.cancelOrder,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY }),
  });
}
