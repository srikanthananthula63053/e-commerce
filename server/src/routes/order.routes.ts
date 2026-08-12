import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { resolveCart } from '../middlewares/resolveCart';
import { validate } from '../middlewares/validate';
import { checkoutSchema, updateOrderStatusSchema } from '../validators/order.validators';
import { Role } from '../generated/prisma/enums';

export const orderRouter = Router();

/**
 * @openapi
 * /orders:
 *   post:
 *     summary: Place an order from the current cart
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Order placed — stock decremented, cart cleared }
 *       400: { description: Cart is empty }
 *       404: { description: Address not found }
 *       409: { description: Insufficient stock on one or more items }
 */
orderRouter.post(
  '/orders',
  authenticate,
  resolveCart,
  validate(checkoutSchema),
  orderController.checkout,
);

/**
 * @openapi
 * /orders:
 *   get:
 *     summary: List the current user's orders
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Paginated order history }
 */
orderRouter.get('/orders', authenticate, orderController.list);

/**
 * @openapi
 * /orders/{id}:
 *   get:
 *     summary: Get an order (must belong to the current user)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: The order }
 *       404: { description: Not found }
 */
orderRouter.get('/orders/:id', authenticate, orderController.getById);

/**
 * @openapi
 * /orders/{id}/cancel:
 *   post:
 *     summary: Cancel an order and restore stock (only while pending/paid/processing)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Cancelled }
 *       409: { description: Order can no longer be cancelled }
 */
orderRouter.post('/orders/:id/cancel', authenticate, orderController.cancel);

/**
 * @openapi
 * /admin/orders:
 *   get:
 *     summary: List all orders (admin only), filterable by status or search
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Matches order id or the owning user's email
 *     responses:
 *       200: { description: Paginated orders }
 */
orderRouter.get('/admin/orders', authenticate, authorize(Role.ADMIN), orderController.listAdmin);

/**
 * @openapi
 * /admin/orders/{id}/status:
 *   put:
 *     summary: Update an order's status (admin only)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Updated }
 *       409: { description: Invalid status transition }
 */
orderRouter.put(
  '/admin/orders/:id/status',
  authenticate,
  authorize(Role.ADMIN),
  validate(updateOrderStatusSchema),
  orderController.updateStatusAdmin,
);
