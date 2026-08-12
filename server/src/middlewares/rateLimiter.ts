import rateLimit from 'express-rate-limit';
import { error as errorEnvelope } from '../utils/apiResponse';
import { env } from '../config/env';

const RATE_LIMIT_ERROR_CODE = 'RATE_LIMITED';

// Applied globally to the whole API.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(errorEnvelope(RATE_LIMIT_ERROR_CODE, 'Too many requests. Try again later.'));
  },
});

// Exported for Phase 5 to attach to login/register/password-reset routes.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(errorEnvelope(RATE_LIMIT_ERROR_CODE, 'Too many attempts. Try again later.'));
  },
});
