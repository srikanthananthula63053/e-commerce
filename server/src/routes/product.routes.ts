import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { createProductSchema, updateProductSchema } from '../validators/product.validators';
import { Role } from '../generated/prisma/enums';
import { reviewRouter } from './review.routes';

export const productRouter = Router();

/**
 * @openapi
 * /products:
 *   get:
 *     summary: List products with filtering, sorting, search, and pagination
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: pageSize
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *         description: Category slug
 *       - in: query
 *         name: minPrice
 *         schema: { type: number }
 *       - in: query
 *         name: maxPrice
 *         schema: { type: number }
 *       - in: query
 *         name: inStock
 *         schema: { type: boolean }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, price_asc, price_desc, name_asc] }
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Full-text search term
 *     responses:
 *       200: { description: A page of products }
 */
productRouter.get('/products', productController.list);

/**
 * @openapi
 * /products/{slug}:
 *   get:
 *     summary: Get a product by slug, with rating and related products
 *     tags: [Products]
 *     responses:
 *       200: { description: The product }
 *       404: { description: Not found }
 */
productRouter.get('/products/:slug', productController.getBySlug);

// Reviews are nested under a specific product: /products/:productId/reviews
productRouter.use('/products/:productId/reviews', reviewRouter);

/**
 * @openapi
 * /products:
 *   post:
 *     summary: Create a product (admin only)
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 */
productRouter.post(
  '/products',
  authenticate,
  authorize(Role.ADMIN),
  validate(createProductSchema),
  productController.create,
);

/**
 * @openapi
 * /products/{id}:
 *   put:
 *     summary: Update a product (admin only)
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Updated }
 *       404: { description: Not found }
 */
productRouter.put(
  '/products/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate(updateProductSchema),
  productController.update,
);

/**
 * @openapi
 * /products/{id}:
 *   delete:
 *     summary: Soft-delete a product (admin only)
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       204: { description: Deleted }
 */
productRouter.delete(
  '/products/:id',
  authenticate,
  authorize(Role.ADMIN),
  productController.remove,
);
