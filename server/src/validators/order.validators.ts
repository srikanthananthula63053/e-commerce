import { z } from 'zod';
import { OrderStatus } from '../generated/prisma/enums';

export const checkoutSchema = z.object({
  addressId: z.string().uuid('addressId must be a valid id').optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
});

export const adminOrderQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  status: z.nativeEnum(OrderStatus).optional(),
  search: z.string().trim().min(1).max(200).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type AdminOrderQuery = z.infer<typeof adminOrderQuerySchema>;
