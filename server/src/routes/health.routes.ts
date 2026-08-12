import { Router } from 'express';
import { getHealth } from '../controllers/health.controller';

export const healthRouter = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Check API and database health
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: The API is healthy and connected to the database.
 *       503:
 *         description: The API is running but the database is unreachable.
 */
healthRouter.get('/health', getHealth);
