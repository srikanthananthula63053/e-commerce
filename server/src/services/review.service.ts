import * as reviewRepository from '../repositories/review.repository';
import * as productRepository from '../repositories/product.repository';
import { AppError } from '../utils/AppError';
import type { CreateReviewInput } from '../validators/review.validators';

export async function listReviews(productId: string) {
  const product = await productRepository.findById(productId);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No product with that id');
  }
  return reviewRepository.findByProduct(productId);
}

export async function createReview(productId: string, userId: string, input: CreateReviewInput) {
  const product = await productRepository.findById(productId);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No product with that id');
  }

  const existing = await reviewRepository.findByUserAndProduct(userId, productId);
  if (existing) {
    throw new AppError(409, 'REVIEW_ALREADY_EXISTS', 'You have already reviewed this product');
  }

  return reviewRepository.create({
    productId,
    userId,
    rating: input.rating,
    comment: input.comment,
  });
}
