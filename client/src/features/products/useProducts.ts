import { useQuery } from '@tanstack/react-query';
import * as productsApi from './productsApi';
import type { ProductListQuery } from './productsApi';

export function useProductList(query: ProductListQuery) {
  return useQuery({
    queryKey: ['products', query],
    queryFn: () => productsApi.listProducts(query),
    placeholderData: (prev) => prev,
  });
}

export function useProductDetail(slug: string | undefined) {
  return useQuery({
    queryKey: ['products', 'detail', slug],
    queryFn: () => productsApi.getProductBySlug(slug!),
    enabled: Boolean(slug),
  });
}
