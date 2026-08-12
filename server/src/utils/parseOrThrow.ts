import type { ZodType } from 'zod';
import { AppError } from './AppError';

// For validating things that aren't the request body (query params, route params) —
// req.body validation goes through the validate() middleware instead.
// Typed as ZodType<T, any, any> rather than ZodSchema<T> (= ZodType<T, any, T>) — schemas
// with .default() have an input type that differs from their output type T, which the
// stricter alias rejects when inferring T at call sites.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseOrThrow<T>(schema: ZodType<T, any, any>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Request failed validation',
      result.error.flatten().fieldErrors,
    );
  }
  return result.data;
}
