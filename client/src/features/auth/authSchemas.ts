import { z } from 'zod';

// Mirrors server/src/validators/auth.validators.ts — kept in sync by hand since the
// client and server aren't yet sharing a schema package (see packages/shared-types).
export const loginSchema = z.object({
  email: z.string().email('Must be a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  email: z.string().email('Must be a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
  name: z.string().min(1, 'Name is required').max(100),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
