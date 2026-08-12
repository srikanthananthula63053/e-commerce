import { prisma } from '../config/prisma';
import type { CartModel, CartItemModel } from '../generated/prisma/models';

const cartItemInclude = {
  product: true,
  variant: true,
} as const;

export function findByUserId(userId: string): Promise<CartModel | null> {
  return prisma.cart.findUnique({ where: { userId } });
}

export function findByGuestToken(guestToken: string): Promise<CartModel | null> {
  return prisma.cart.findUnique({ where: { guestToken } });
}

export function findById(id: string): Promise<CartModel | null> {
  return prisma.cart.findUnique({ where: { id } });
}

export function createForUser(userId: string): Promise<CartModel> {
  return prisma.cart.create({ data: { userId } });
}

export function createGuest(guestToken: string): Promise<CartModel> {
  return prisma.cart.create({ data: { guestToken } });
}

export function findItems(cartId: string) {
  return prisma.cartItem.findMany({
    where: { cartId },
    include: cartItemInclude,
    orderBy: { createdAt: 'asc' },
  });
}

export function findItemById(id: string) {
  return prisma.cartItem.findUnique({ where: { id }, include: cartItemInclude });
}

// NULL variantId isn't deduplicated by the DB unique constraint (see schema.prisma comment
// on CartItem), so lookups and upserts for the "no variant selected" case go through this
// explicit find-then-create/update instead of Prisma's upsert().
export function findItemByProductAndVariant(
  cartId: string,
  productId: string,
  variantId: string | null,
) {
  return prisma.cartItem.findFirst({
    where: { cartId, productId, variantId },
    include: cartItemInclude,
  });
}

export function createItem(
  cartId: string,
  productId: string,
  variantId: string | null,
  quantity: number,
) {
  return prisma.cartItem.create({
    data: { cartId, productId, variantId, quantity },
    include: cartItemInclude,
  });
}

export function updateItemQuantity(id: string, quantity: number) {
  return prisma.cartItem.update({
    where: { id },
    data: { quantity },
    include: cartItemInclude,
  });
}

export function deleteItem(id: string): Promise<CartItemModel> {
  return prisma.cartItem.delete({ where: { id } });
}

export function deleteAllItems(cartId: string): Promise<{ count: number }> {
  return prisma.cartItem.deleteMany({ where: { cartId } });
}

export function deleteCart(id: string): Promise<CartModel> {
  return prisma.cart.delete({ where: { id } });
}
