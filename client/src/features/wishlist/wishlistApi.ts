import { api } from '../../lib/axios';

export interface WishlistItemDTO {
  id: string;
  productId: string;
  createdAt: string;
  product: {
    id: string;
    name: string;
    slug: string;
    price: string;
    images?: { url: string }[];
  };
}

export async function listWishlist(): Promise<WishlistItemDTO[]> {
  const res = await api.get<{ success: true; data: { wishlist: WishlistItemDTO[] } }>('/wishlist');
  return res.data.data.wishlist;
}

export async function addToWishlist(productId: string): Promise<void> {
  await api.post(`/wishlist/${productId}`);
}

export async function removeFromWishlist(productId: string): Promise<void> {
  await api.delete(`/wishlist/${productId}`);
}
