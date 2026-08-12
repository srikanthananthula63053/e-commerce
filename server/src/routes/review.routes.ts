import { Router } from 'express';
import * as reviewController from '../controllers/review.controller';
import { authenticate } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';
import { createReviewSchema } from '../validators/review.validators';

// Mounted at /products/:productId/reviews — mergeParams so req.params.productId is visible here.
export const reviewRouter = Router({ mergeParams: true });

/**
 * @openapi
 * /products/{productId}/reviews:
 *   get:
 *     summary: List reviews for a product
 *     tags: [Reviews]
 *     responses:
 *       200: { description: List of reviews }
 *       404: { description: Product not found }
 */
reviewRouter.get('/', reviewController.list);

/**
 * @openapi
 * /products/{productId}/reviews:
 *   post:
 *     summary: Leave a review for a product (one per user per product)
 *     tags: [Reviews]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Review created }
 *       409: { description: You've already reviewed this product }
 */
reviewRouter.post('/', authenticate, validate(createReviewSchema), reviewController.create);
