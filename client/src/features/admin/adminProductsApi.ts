import { api } from '../../lib/axios';
import type { ProductDetailDTO, ProductListItemDTO } from '../products/productsApi';

export interface ProductFormInput {
  name: string;
  description?: string;
  price: number;
  sku: string;
  stock: number;
  categoryId: string;
  imageUrl?: string;
}

function toPayload(input: ProductFormInput) {
  const { imageUrl, ...rest } = input;
  return {
    ...rest,
    images: imageUrl ? [{ url: imageUrl, position: 0 }] : undefined,
  };
}

export async function createProduct(input: ProductFormInput): Promise<ProductDetailDTO> {
  const res = await api.post<{ success: true; data: { product: ProductDetailDTO } }>(
    '/products',
    toPayload(input),
  );
  return res.data.data.product;
}

export async function updateProduct(
  id: string,
  input: Partial<ProductFormInput>,
): Promise<ProductDetailDTO> {
  const { imageUrl, ...rest } = input;
  const payload = {
    ...rest,
    ...(imageUrl !== undefined ? { images: [{ url: imageUrl, position: 0 }] } : {}),
  };
  const res = await api.put<{ success: true; data: { product: ProductDetailDTO } }>(
    `/products/${id}`,
    payload,
  );
  return res.data.data.product;
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete(`/products/${id}`);
}

export async function uploadProductImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const res = await api.post<{ success: true; data: { url: string } }>(
    '/uploads/product-image',
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return res.data.data.url;
}

export type { ProductListItemDTO };
