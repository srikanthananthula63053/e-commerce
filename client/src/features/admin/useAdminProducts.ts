import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as adminProductsApi from './adminProductsApi';
import type { ProductFormInput } from './adminProductsApi';

function invalidateProductQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['products'] });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminProductsApi.createProduct,
    onSuccess: () => invalidateProductQueries(queryClient),
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ProductFormInput> }) =>
      adminProductsApi.updateProduct(id, input),
    onSuccess: () => invalidateProductQueries(queryClient),
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminProductsApi.deleteProduct,
    onSuccess: () => invalidateProductQueries(queryClient),
  });
}
