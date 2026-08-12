import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as adminCategoriesApi from './adminCategoriesApi';
import type { CategoryFormInput } from './adminCategoriesApi';

function invalidate(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['categories'] });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminCategoriesApi.createCategory,
    onSuccess: () => invalidate(queryClient),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<CategoryFormInput> }) =>
      adminCategoriesApi.updateCategory(id, input),
    onSuccess: () => invalidate(queryClient),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminCategoriesApi.deleteCategory,
    onSuccess: () => invalidate(queryClient),
  });
}
