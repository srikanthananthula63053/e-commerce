import { api } from '../../lib/axios';

export interface CartItemDTO {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price: string;
    images?: { url: string }[];
  };
  variant: { id: string; name: string; value: string } | null;
}

export interface CartDTO {
  id: string;
  items: CartItemDTO[];
  subtotal: number;
  itemCount: number;
}

interface CartEnvelope {
  success: true;
  data: { cart: CartDTO };
}

export async function getCart(): Promise<CartDTO> {
  const res = await api.get<CartEnvelope>('/cart');
  return res.data.data.cart;
}

export async function addItem(input: {
  productId: string;
  variantId?: string;
  quantity?: number;
}): Promise<CartDTO> {
  const res = await api.post<CartEnvelope>('/cart/items', input);
  return res.data.data.cart;
}

export async function updateItem(itemId: string, quantity: number): Promise<CartDTO> {
  const res = await api.put<CartEnvelope>(`/cart/items/${itemId}`, { quantity });
  return res.data.data.cart;
}

export async function removeItem(itemId: string): Promise<CartDTO> {
  const res = await api.delete<CartEnvelope>(`/cart/items/${itemId}`);
  return res.data.data.cart;
}

export async function clearCart(): Promise<CartDTO> {
  const res = await api.delete<CartEnvelope>('/cart');
  return res.data.data.cart;
}

export async function mergeCart(): Promise<CartDTO> {
  const res = await api.post<CartEnvelope>('/cart/merge');
  return res.data.data.cart;
}
