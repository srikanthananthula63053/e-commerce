import { prisma } from '../config/prisma';
import type { WishlistModel } from '../generated/prisma/models';

export function findByUser(userId: string) {
  return prisma.wishlist.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      product: {
        include: { images: { orderBy: { position: 'asc' }, take: 1 } },
      },
    },
  });
}

export function findOne(userId: string, productId: string): Promise<WishlistModel | null> {
  return prisma.wishlist.findUnique({ where: { userId_productId: { userId, productId } } });
}

export function create(userId: string, productId: string): Promise<WishlistModel> {
  return prisma.wishlist.create({ data: { userId, productId } });
}

export async function remove(userId: string, productId: string): Promise<void> {
  await prisma.wishlist.deleteMany({ where: { userId, productId } });
}
