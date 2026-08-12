import { prisma } from '../config/prisma';
import type { ReviewModel } from '../generated/prisma/models';

export function findByProduct(productId: string) {
  return prisma.review.findMany({
    where: { productId },
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { id: true, name: true } } },
  });
}

export function findByUserAndProduct(
  userId: string,
  productId: string,
): Promise<ReviewModel | null> {
  return prisma.review.findUnique({ where: { productId_userId: { productId, userId } } });
}

export interface CreateReviewData {
  productId: string;
  userId: string;
  rating: number;
  comment?: string;
}

export function create(data: CreateReviewData) {
  return prisma.review.create({
    data,
    include: { user: { select: { id: true, name: true } } },
  });
}
