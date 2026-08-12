import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { setUserActiveSchema } from '../validators/user.validators';
import { Role } from '../generated/prisma/enums';

export const userRouter = Router();

/**
 * @openapi
 * /users:
 *   get:
 *     summary: List all users, optionally filtered by search (admin only)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Matches email or name
 *     responses:
 *       200: { description: List of users }
 *       401: { description: Not authenticated }
 *       403: { description: Authenticated but not an admin }
 */
userRouter.get('/users', authenticate, authorize(Role.ADMIN), userController.list);

/**
 * @openapi
 * /admin/customers/{id}/status:
 *   put:
 *     summary: Enable or disable a customer account (admin only)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Updated }
 *       400: { description: Cannot disable your own account }
 *       404: { description: Not found }
 */
userRouter.put(
  '/admin/customers/:id/status',
  authenticate,
  authorize(Role.ADMIN),
  validate(setUserActiveSchema),
  userController.setActive,
);
