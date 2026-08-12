import { describe, it, expect } from 'vitest';
import { AppError } from './AppError';

describe('AppError', () => {
  it('carries statusCode, code, message, and optional details', () => {
    const err = new AppError(409, 'SKU_IN_USE', 'A product with that SKU already exists', {
      sku: 'ABC-1',
    });

    expect(err).toBeInstanceOf(Error);
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe('SKU_IN_USE');
    expect(err.message).toBe('A product with that SKU already exists');
    expect(err.details).toEqual({ sku: 'ABC-1' });
  });

  it('leaves details undefined when not provided', () => {
    const err = new AppError(404, 'NOT_FOUND', 'Missing');
    expect(err.details).toBeUndefined();
  });

  it('has a captured stack trace', () => {
    const err = new AppError(500, 'X', 'y');
    expect(err.stack).toContain('AppError');
  });
});
