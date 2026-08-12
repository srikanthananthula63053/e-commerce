import * as wishlistRepository from '../repositories/wishlist.repository';
import * as productRepository from '../repositories/product.repository';
import { AppError } from '../utils/AppError';

export function listWishlist(userId: string) {
  return wishlistRepository.findByUser(userId);
}

export async function addToWishlist(userId: string, productId: string) {
  const product = await productRepository.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No product with that id');
  }

  const existing = await wishlistRepository.findOne(userId, productId);
  if (existing) return existing; // idempotent — already wishlisted

  return wishlistRepository.create(userId, productId);
}

export async function removeFromWishlist(userId: string, productId: string): Promise<void> {
  await wishlistRepository.remove(userId, productId); // idempotent — no-op if absent
}
