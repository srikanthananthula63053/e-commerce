import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as reviewsApi from './reviewsApi';

export function useReviews(productId: string | undefined) {
  return useQuery({
    queryKey: ['reviews', productId],
    queryFn: () => reviewsApi.listReviews(productId!),
    enabled: Boolean(productId),
  });
}

export function useCreateReview(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { rating: number; comment?: string }) =>
      reviewsApi.createReview(productId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      queryClient.invalidateQueries({ queryKey: ['products', 'detail'] });
    },
  });
}
