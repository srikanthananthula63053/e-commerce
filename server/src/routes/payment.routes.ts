import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { createPaymentIntentSchema, refundSchema } from '../validators/payment.validators';
import { Role } from '../generated/prisma/enums';

export const paymentRouter = Router();

/**
 * @openapi
 * /payments/create-intent:
 *   post:
 *     summary: Create (or reuse) a Stripe PaymentIntent for an order
 *     tags: [Payments]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "Returns { clientSecret } for Stripe Elements to confirm" }
 *       404: { description: Order not found }
 *       409: { description: Order is not in a payable state }
 *       503: { description: Payments are not configured on this server }
 */
paymentRouter.post(
  '/payments/create-intent',
  authenticate,
  validate(createPaymentIntentSchema),
  paymentController.createIntent,
);

/**
 * @openapi
 * /admin/orders/{id}/refund:
 *   post:
 *     summary: Refund an order's payment (full or partial), admin only
 *     tags: [Payments]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Refunded — order status set to REFUNDED }
 *       409: { description: No successful payment to refund }
 */
paymentRouter.post(
  '/admin/orders/:id/refund',
  authenticate,
  authorize(Role.ADMIN),
  validate(refundSchema),
  paymentController.refund,
);
