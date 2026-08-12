import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminCustomersApi from './adminCustomersApi';

export function useAdminCustomers(search?: string) {
  return useQuery({
    queryKey: ['admin', 'customers', search],
    queryFn: () => adminCustomersApi.listCustomers(search),
  });
}

export function useSetCustomerActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminCustomersApi.setCustomerActive(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] }),
  });
}
