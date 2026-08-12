import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminOrdersApi from './adminOrdersApi';
import type { AdminOrderQuery } from './adminOrdersApi';

export function useAdminOrders(query: AdminOrderQuery) {
  return useQuery({
    queryKey: ['admin', 'orders', query],
    queryFn: () => adminOrdersApi.listOrdersAdmin(query),
    placeholderData: (prev) => prev,
  });
}

function invalidate(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
  queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
}

export function useUpdateOrderStatusAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: adminOrdersApi.AdminOrderDTO['status'] }) =>
      adminOrdersApi.updateOrderStatus(id, status),
    onSuccess: () => invalidate(queryClient),
  });
}

export function useRefundOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, amount }: { id: string; amount?: number }) =>
      adminOrdersApi.refundOrder(id, amount),
    onSuccess: () => invalidate(queryClient),
  });
}
