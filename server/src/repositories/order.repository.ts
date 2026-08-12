import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import type { OrderModel } from '../generated/prisma/models';
import type { OrderStatus } from '../generated/prisma/enums';

const orderInclude = {
  items: true,
  payment: true,
  shippingAddress: true,
} as const;

export interface PlaceOrderItem {
  productId: string;
  variantId: string | null;
  productName: string;
  variantName: string | null;
  variantValue: string | null;
  unitPrice: number;
  quantity: number;
}

export interface ShippingSnapshot {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface PlaceOrderInput {
  userId: string;
  cartId: string;
  items: PlaceOrderItem[];
  total: number;
  shippingAddressId: string | null;
  shippingSnapshot: ShippingSnapshot | null;
}

// The atomic, race-safe core of checkout. Each stock decrement is a single conditional
// UPDATE (WHERE stock >= qty) — if two checkouts race for the last unit, the second
// UPDATE's WHERE clause matches zero rows (Postgres serializes row-level writes), we
// detect that via the returned count, and throw — which rolls back the entire
// transaction (every decrement so far, the order, the cart clear), all or nothing.
export async function placeOrder(input: PlaceOrderInput) {
  return prisma.$transaction(async (tx) => {
    for (const item of input.items) {
      const label = item.variantValue
        ? `${item.productName} (${item.variantValue})`
        : item.productName;

      if (item.variantId) {
        const result = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (result.count === 0) {
          throw new AppError(409, 'INSUFFICIENT_STOCK', `Insufficient stock for ${label}`);
        }
      } else {
        const result = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (result.count === 0) {
          throw new AppError(409, 'INSUFFICIENT_STOCK', `Insufficient stock for ${label}`);
        }
      }
    }

    const order = await tx.order.create({
      data: {
        userId: input.userId,
        total: input.total,
        shippingAddressId: input.shippingAddressId,
        shippingLine1: input.shippingSnapshot?.line1,
        shippingLine2: input.shippingSnapshot?.line2,
        shippingCity: input.shippingSnapshot?.city,
        shippingState: input.shippingSnapshot?.state,
        shippingPostalCode: input.shippingSnapshot?.postalCode,
        shippingCountry: input.shippingSnapshot?.country,
        items: {
          create: input.items.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            variantId: item.variantId,
            variantName: item.variantName,
            variantValue: item.variantValue,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
          })),
        },
      },
      include: orderInclude,
    });

    await tx.cartItem.deleteMany({ where: { cartId: input.cartId } });

    return order;
  });
}

export function findByUser(userId: string, page: number, pageSize: number) {
  return prisma.$transaction([
    prisma.order.findMany({
      where: { userId },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.order.count({ where: { userId } }),
  ]);
}

export function findById(id: string) {
  return prisma.order.findUnique({ where: { id }, include: orderInclude });
}

export interface AdminListFilters {
  status?: OrderStatus;
  search?: string; // matches order id or the owning user's email
}

export function findAllForAdmin(filters: AdminListFilters, page: number, pageSize: number) {
  const where = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.search
      ? {
          OR: [
            { id: filters.search },
            { user: { email: { contains: filters.search, mode: 'insensitive' as const } } },
          ],
        }
      : {}),
  };

  return prisma.$transaction([
    prisma.order.findMany({
      where,
      include: { ...orderInclude, user: { select: { id: true, email: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.order.count({ where }),
  ]);
}

export function updateStatus(id: string, status: OrderStatus): Promise<OrderModel> {
  return prisma.order.update({ where: { id }, data: { status } });
}

// Restores stock for every line item, then marks the order cancelled — all in one
// transaction so a partial restore never happens.
export async function cancelAndRestoreStock(id: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) return null;

    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      } else if (item.productId) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      // If both are null, the product/variant was hard-deleted — nothing to restore.
    }

    return tx.order.update({ where: { id }, data: { status: 'CANCELLED' }, include: orderInclude });
  });
}
