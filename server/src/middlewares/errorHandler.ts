import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { error as errorEnvelope } from '../utils/apiResponse';
import { env } from '../config/env';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `No route matches ${req.method} ${req.originalUrl}`));
}

// body-parser (via express.json()) throws plain Error subclasses — not AppError — for
// client-side request problems: malformed JSON (SyntaxError, 400) and oversized bodies
// (PayloadTooLargeError, 413) chief among them. Both come from the `http-errors` package
// internally, which always sets a matching numeric `.status` and `.statusCode`, and
// `.expose = true` specifically for 4xx (client-fault) errors — so any error carrying
// that shape is safe to report with its own status and message, not fall through to a
// generic 500.
interface ExposedHttpError extends Error {
  status?: number;
  statusCode?: number;
  expose: true;
}

function isExposedClientError(err: unknown): err is ExposedHttpError {
  if (!(err instanceof Error) || (err as { expose?: unknown }).expose !== true) return false;
  const status =
    (err as { status?: number; statusCode?: number }).status ??
    (err as { statusCode?: number }).statusCode;
  return typeof status === 'number' && status >= 400 && status < 500;
}

// Express only recognizes an error-handling middleware if it declares all 4 params.
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      req.log?.error({ err }, err.message);
    }
    res.status(err.statusCode).json(errorEnvelope(err.code, err.message, err.details));
    return;
  }

  if (isExposedClientError(err)) {
    const status = (err.status ?? err.statusCode)!;
    res.status(status).json(errorEnvelope('BAD_REQUEST', err.message));
    return;
  }

  req.log?.error({ err }, 'Unhandled error');

  const message =
    env.NODE_ENV === 'production'
      ? 'Something went wrong. Please try again later.'
      : err instanceof Error
        ? err.message
        : 'Unknown error';

  res.status(500).json(errorEnvelope('INTERNAL_SERVER_ERROR', message));
}
