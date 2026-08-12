import { api } from '../../lib/axios';

export interface ProductImageDTO {
  id: string;
  url: string;
  position: number;
}

export interface ProductVariantDTO {
  id: string;
  name: string;
  value: string;
  stock: number;
  priceDelta: string;
}

export interface ProductListItemDTO {
  id: string;
  name: string;
  slug: string;
  price: string;
  stock: number;
  images: ProductImageDTO[];
}

export interface ProductDetailDTO extends ProductListItemDTO {
  description: string | null;
  sku: string;
  categoryId: string;
  variants: ProductVariantDTO[];
  category: { id: string; name: string; slug: string };
  rating: { average: number | null; count: number };
  related: ProductListItemDTO[];
}

export interface ProductListQuery {
  page?: number;
  pageSize?: number;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'name_asc';
  q?: string;
}

interface ProductListEnvelope {
  success: true;
  data: { products: ProductListItemDTO[] };
  meta: { page: number; pageSize: number; totalItems: number; totalPages: number };
}

export async function listProducts(query: ProductListQuery = {}) {
  const res = await api.get<ProductListEnvelope>('/products', {
    params: { pageSize: 12, ...query },
  });
  return { products: res.data.data.products, meta: res.data.meta };
}

export async function getProductBySlug(slug: string): Promise<ProductDetailDTO> {
  const res = await api.get<{ success: true; data: { product: ProductDetailDTO } }>(
    `/products/${slug}`,
  );
  return res.data.data.product;
}
