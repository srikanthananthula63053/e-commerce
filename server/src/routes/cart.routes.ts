import { Router } from 'express';
import * as cartController from '../controllers/cart.controller';
import { authenticate } from '../middlewares/authenticate';
import { optionalAuthenticate } from '../middlewares/optionalAuthenticate';
import { resolveCart } from '../middlewares/resolveCart';
import { validate } from '../middlewares/validate';
import { addCartItemSchema, updateCartItemSchema } from '../validators/cart.validators';

export const cartRouter = Router();

// Guest or logged-in — resolveCart finds/creates the right cart either way.
cartRouter.use(optionalAuthenticate, resolveCart);

/**
 * @openapi
 * /cart:
 *   get:
 *     summary: Get the current cart (guest or logged-in)
 *     tags: [Cart]
 *     responses:
 *       200: { description: The cart, with live-computed prices and totals }
 */
cartRouter.get('/cart', cartController.getCart);

/**
 * @openapi
 * /cart/items:
 *   post:
 *     summary: Add an item to the cart
 *     tags: [Cart]
 *     responses:
 *       201: { description: Item added, returns the updated cart }
 *       404: { description: Product not found }
 *       409: { description: Insufficient stock }
 */
cartRouter.post('/cart/items', validate(addCartItemSchema), cartController.addItem);

/**
 * @openapi
 * /cart/items/{id}:
 *   put:
 *     summary: Set a cart item's quantity
 *     tags: [Cart]
 *     responses:
 *       200: { description: Updated cart }
 *       404: { description: No such cart item }
 *       409: { description: Insufficient stock }
 */
cartRouter.put('/cart/items/:id', validate(updateCartItemSchema), cartController.updateItem);

/**
 * @openapi
 * /cart/items/{id}:
 *   delete:
 *     summary: Remove an item from the cart
 *     tags: [Cart]
 *     responses:
 *       200: { description: Updated cart }
 */
cartRouter.delete('/cart/items/:id', cartController.removeItem);

/**
 * @openapi
 * /cart:
 *   delete:
 *     summary: Clear all items from the cart
 *     tags: [Cart]
 *     responses:
 *       200: { description: Emptied cart }
 */
cartRouter.delete('/cart', cartController.clearCart);

/**
 * @openapi
 * /cart/merge:
 *   post:
 *     summary: Merge the guest cart (if any) into the logged-in user's cart
 *     tags: [Cart]
 *     security: [{ bearerAuth: [] }]
 *     description: >
 *       Call once right after login/register. Sums quantities for matching product+variant
 *       pairs, clamped to current stock, then clears the guest cart cookie.
 *     responses:
 *       200: { description: The merged cart }
 *       401: { description: Not authenticated }
 */
cartRouter.post('/cart/merge', authenticate, cartController.mergeCart);
