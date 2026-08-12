import { Router } from 'express';
import * as wishlistController from '../controllers/wishlist.controller';
import { authenticate } from '../middlewares/authenticate';

export const wishlistRouter = Router();

wishlistRouter.use(authenticate); // wishlist requires an account — no guest support

/**
 * @openapi
 * /wishlist:
 *   get:
 *     summary: List the current user's wishlist
 *     tags: [Wishlist]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Wishlist items with product details }
 */
wishlistRouter.get('/wishlist', wishlistController.list);

/**
 * @openapi
 * /wishlist/{productId}:
 *   post:
 *     summary: Add a product to the wishlist (idempotent)
 *     tags: [Wishlist]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Added (or already present) }
 *       404: { description: Product not found }
 */
wishlistRouter.post('/wishlist/:productId', wishlistController.add);

/**
 * @openapi
 * /wishlist/{productId}:
 *   delete:
 *     summary: Remove a product from the wishlist (idempotent)
 *     tags: [Wishlist]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       204: { description: Removed (or already absent) }
 */
wishlistRouter.delete('/wishlist/:productId', wishlistController.remove);
