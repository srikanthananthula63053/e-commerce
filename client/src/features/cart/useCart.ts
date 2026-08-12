import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as cartApi from './cartApi';
import type { CartDTO } from './cartApi';

const CART_QUERY_KEY = ['cart'];

export function useCart() {
  return useQuery({ queryKey: CART_QUERY_KEY, queryFn: cartApi.getCart });
}

function useCartMutation<TVariables>(mutationFn: (vars: TVariables) => Promise<CartDTO>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (cart) => {
      queryClient.setQueryData<CartDTO>(CART_QUERY_KEY, cart);
    },
  });
}

export function useAddToCart() {
  return useCartMutation(cartApi.addItem);
}

export function useUpdateCartItem() {
  return useCartMutation((vars: { itemId: string; quantity: number }) =>
    cartApi.updateItem(vars.itemId, vars.quantity),
  );
}

export function useRemoveCartItem() {
  return useCartMutation((itemId: string) => cartApi.removeItem(itemId));
}

export function useClearCart() {
  return useCartMutation<void>(() => cartApi.clearCart());
}

export function useMergeCart() {
  return useCartMutation<void>(() => cartApi.mergeCart());
}
