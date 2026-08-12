import { api } from '../../lib/axios';
import type { OrderDTO, OrderStatus } from '../orders/ordersApi';

export interface AdminOrderDTO extends OrderDTO {
  user: { id: string; name: string; email: string };
}

export interface AdminOrderQuery {
  page?: number;
  pageSize?: number;
  status?: OrderStatus;
  search?: string;
}

interface AdminOrderListEnvelope {
  success: true;
  data: { orders: AdminOrderDTO[] };
  meta: { page: number; pageSize: number; totalItems: number; totalPages: number };
}

export async function listOrdersAdmin(query: AdminOrderQuery = {}) {
  const res = await api.get<AdminOrderListEnvelope>('/admin/orders', {
    params: { pageSize: 20, ...query },
  });
  return { orders: res.data.data.orders, meta: res.data.meta };
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<AdminOrderDTO> {
  const res = await api.put<{ success: true; data: { order: AdminOrderDTO } }>(
    `/admin/orders/${id}/status`,
    { status },
  );
  return res.data.data.order;
}

export async function refundOrder(id: string, amount?: number): Promise<AdminOrderDTO> {
  const res = await api.post<{ success: true; data: { order: AdminOrderDTO } }>(
    `/admin/orders/${id}/refund`,
    amount ? { amount } : {},
  );
  return res.data.data.order;
}
