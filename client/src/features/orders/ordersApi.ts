import { api } from '../../lib/axios';

export interface OrderItemDTO {
  id: string;
  productId: string | null;
  productName: string;
  variantId: string | null;
  variantName: string | null;
  variantValue: string | null;
  unitPrice: string;
  quantity: number;
}

export type OrderStatus =
  'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';

export interface OrderDTO {
  id: string;
  status: OrderStatus;
  total: string;
  shippingLine1: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingPostalCode: string | null;
  shippingCountry: string | null;
  createdAt: string;
  items: OrderItemDTO[];
}

interface OrderEnvelope {
  success: true;
  data: { order: OrderDTO };
}

export async function checkout(addressId?: string): Promise<OrderDTO> {
  const res = await api.post<OrderEnvelope>('/orders', addressId ? { addressId } : {});
  return res.data.data.order;
}

export async function listOrders(): Promise<OrderDTO[]> {
  const res = await api.get<{ success: true; data: { orders: OrderDTO[] } }>('/orders', {
    params: { pageSize: 50 },
  });
  return res.data.data.orders;
}

export async function getOrder(id: string): Promise<OrderDTO> {
  const res = await api.get<OrderEnvelope>(`/orders/${id}`);
  return res.data.data.order;
}

export async function cancelOrder(id: string): Promise<OrderDTO> {
  const res = await api.post<OrderEnvelope>(`/orders/${id}/cancel`);
  return res.data.data.order;
}
