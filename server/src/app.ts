import 'express-async-errors';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { API_PREFIX } from './config/constants';
import { swaggerSpec } from './config/swagger';
import { requestLogger } from './middlewares/requestLogger';
import { apiLimiter } from './middlewares/rateLimiter';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler';
import { apiRouter } from './routes';
import * as paymentController from './controllers/payment.controller';

export const app = express();

app.use(requestLogger);
app.use(helmet());
// credentials: true is required so the browser sends/receives the httpOnly refresh cookie
// across the client (5180) <-> server (4010) origin boundary in dev.
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(compression());

/**
 * @openapi
 * /payments/webhook:
 *   post:
 *     summary: Stripe webhook receiver — the source of truth for payment status
 *     tags: [Payments]
 *     description: >
 *       Verifies the Stripe-Signature header against STRIPE_WEBHOOK_SECRET. Only this
 *       endpoint transitions an order to PAID — never the client-side redirect. Replaying
 *       the same event is a no-op (see payment.service.ts's idempotency guard).
 *     responses:
 *       200: { description: Event processed (or intentionally ignored) }
 *       400: { description: Missing/invalid Stripe-Signature }
 */
// Stripe's signature verification needs the exact raw request bytes, so this is
// registered with express.raw() ahead of the global express.json() below — by the time
// a request reaches this route it's fully handled here and never reaches express.json().
app.post(
  `${API_PREFIX}/payments/webhook`,
  express.raw({ type: 'application/json' }),
  paymentController.handleWebhook,
);

app.use(express.json());
app.use(cookieParser());

// This process only ever serves the API (the storefront is a separate Vite/nginx
// origin) — a bare GET / is never a "real" client request, just someone or something
// (a browser, an uptime check) hitting the origin directly. Identify the service and
// point them at something useful instead of a bare 404.
app.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      name: 'pern-ecommerce-api',
      docs: `${API_PREFIX}/docs`,
      health: `${API_PREFIX}/health`,
    },
  });
});

app.use(`${API_PREFIX}/docs`, swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use(API_PREFIX, apiLimiter, apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);
