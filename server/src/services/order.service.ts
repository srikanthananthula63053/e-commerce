import * as orderRepository from '../repositories/order.repository';
import * as addressRepository from '../repositories/address.repository';
import * as userRepository from '../repositories/user.repository';
import * as cartService from './cart.service';
import { enqueueOrderConfirmationEmail, enqueueOrderShippedEmail } from '../jobs/email.queue';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';
import type { CartModel } from '../generated/prisma/models';
import type { OrderStatus } from '../generated/prisma/enums';

const CANCELLABLE_STATUSES: OrderStatus[] = ['PENDING', 'PAID', 'PROCESSING'];

// Admin status updates move forward one step at a time along this sequence, or jump to
// CANCELLED/REFUNDED from any non-terminal state.
const ORDER_SEQUENCE: OrderStatus[] = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export async function checkout(userId: string, cart: CartModel, addressId: string | undefined) {
  const hydrated = await cartService.hydrateCart(cart);

  if (hydrated.items.length === 0) {
    throw new AppError(400, 'EMPTY_CART', 'Your cart is empty');
  }

  let shippingAddressId: string | null = null;
  let shippingSnapshot: orderRepository.ShippingSnapshot | null = null;

  if (addressId) {
    const address = await addressRepository.findById(addressId);
    if (!address || address.userId !== userId) {
      throw new AppError(404, 'ADDRESS_NOT_FOUND', 'No address with that id');
    }
    shippingAddressId = address.id;
    shippingSnapshot = {
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
    };
  }

  const items: orderRepository.PlaceOrderItem[] = hydrated.items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    productName: item.product.name,
    variantName: item.variant?.name ?? null,
    variantValue: item.variant?.value ?? null,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
  }));

  const order = await orderRepository.placeOrder({
    userId,
    cartId: cart.id,
    items,
    total: hydrated.subtotal,
    shippingAddressId,
    shippingSnapshot,
  });

  // Best-effort — checkout has already succeeded at this point, so a queue/Redis
  // hiccup here shouldn't fail the order.
  try {
    const user = await userRepository.findById(userId);
    if (user) {
      await enqueueOrderConfirmationEmail({
        to: user.email,
        orderId: order.id,
        total: Number(order.total),
      });
    }
  } catch (err) {
    logger.error({ err, orderId: order.id }, 'Failed to enqueue order confirmation email');
  }

  return order;
}

export async function listOrders(userId: string, page: number, pageSize: number) {
  const [orders, total] = await orderRepository.findByUser(userId, page, pageSize);
  return {
    orders,
    meta: {
      page,
      pageSize,
      totalItems: total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function getOrder(userId: string, orderId: string) {
  const order = await orderRepository.findById(orderId);
  if (!order || order.userId !== userId) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'No order with that id');
  }
  return order;
}

export async function cancelOrder(userId: string, orderId: string) {
  const order = await orderRepository.findById(orderId);
  if (!order || order.userId !== userId) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'No order with that id');
  }
  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    throw new AppError(
      409,
      'ORDER_NOT_CANCELLABLE',
      `An order with status ${order.status} can no longer be cancelled`,
    );
  }
  return orderRepository.cancelAndRestoreStock(orderId);
}

export async function listOrdersAdmin(
  filters: orderRepository.AdminListFilters,
  page: number,
  pageSize: number,
) {
  const [orders, total] = await orderRepository.findAllForAdmin(filters, page, pageSize);
  return {
    orders,
    meta: {
      page,
      pageSize,
      totalItems: total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;

  if (to === 'CANCELLED' || to === 'REFUNDED') {
    return from !== 'DELIVERED' && from !== 'CANCELLED' && from !== 'REFUNDED';
  }

  const fromIndex = ORDER_SEQUENCE.indexOf(from);
  const toIndex = ORDER_SEQUENCE.indexOf(to);
  if (fromIndex === -1 || toIndex === -1) return false; // from is a terminal state
  return toIndex === fromIndex + 1; // one step forward at a time
}

export async function updateOrderStatusAdmin(orderId: string, newStatus: OrderStatus) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'No order with that id');
  }

  if (!isValidTransition(order.status, newStatus)) {
    throw new AppError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Cannot move an order from ${order.status} to ${newStatus}`,
    );
  }

  // Cancelling restores stock (the sale didn't happen); a refund doesn't automatically
  // imply the item was returned, so it's left to a dedicated flow in Phase 9.
  if (newStatus === 'CANCELLED') {
    return orderRepository.cancelAndRestoreStock(orderId);
  }

  const updated = await orderRepository.updateStatus(orderId, newStatus);

  if (newStatus === 'SHIPPED') {
    try {
      const user = await userRepository.findById(order.userId);
      if (user) {
        await enqueueOrderShippedEmail({ to: user.email, orderId: order.id });
      }
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to enqueue order shipped email');
    }
  }

  return updated;
}
