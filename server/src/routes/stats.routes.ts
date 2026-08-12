import { Router } from 'express';
import * as statsController from '../controllers/stats.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { Role } from '../generated/prisma/enums';

export const statsRouter = Router();

/**
 * @openapi
 * /admin/stats/summary:
 *   get:
 *     summary: Dashboard summary — revenue, orders, customers, low stock, recent orders, sales trend, top products (admin only)
 *     tags: [Admin]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Summary stats }
 */
statsRouter.get(
  '/admin/stats/summary',
  authenticate,
  authorize(Role.ADMIN),
  statsController.summary,
);
