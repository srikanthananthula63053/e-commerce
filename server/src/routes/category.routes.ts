import { Router } from 'express';
import * as categoryController from '../controllers/category.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validators';
import { Role } from '../generated/prisma/enums';

export const categoryRouter = Router();

/**
 * @openapi
 * /categories:
 *   get:
 *     summary: List the category tree
 *     tags: [Categories]
 *     responses:
 *       200: { description: Top-level categories with nested children }
 */
categoryRouter.get('/categories', categoryController.list);

/**
 * @openapi
 * /categories/{slug}:
 *   get:
 *     summary: Get a category by slug
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: The category }
 *       404: { description: Not found }
 */
categoryRouter.get('/categories/:slug', categoryController.getBySlug);

/**
 * @openapi
 * /categories:
 *   post:
 *     summary: Create a category (admin only)
 *     tags: [Categories]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 */
categoryRouter.post(
  '/categories',
  authenticate,
  authorize(Role.ADMIN),
  validate(createCategorySchema),
  categoryController.create,
);

/**
 * @openapi
 * /categories/{id}:
 *   put:
 *     summary: Update a category (admin only)
 *     tags: [Categories]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Updated }
 *       404: { description: Not found }
 */
categoryRouter.put(
  '/categories/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate(updateCategorySchema),
  categoryController.update,
);

/**
 * @openapi
 * /categories/{id}:
 *   delete:
 *     summary: Delete a category (admin only) — must have no children or products
 *     tags: [Categories]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       204: { description: Deleted }
 *       409: { description: Category still has children or products }
 */
categoryRouter.delete(
  '/categories/:id',
  authenticate,
  authorize(Role.ADMIN),
  categoryController.remove,
);
