import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4010),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_ACCESS_SECRET: z.string().min(1, 'JWT_ACCESS_SECRET is required'),
  JWT_REFRESH_SECRET: z.string().min(1, 'JWT_REFRESH_SECRET is required'),
  // Comma-separated list of allowed CORS origins.
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5180')
    .transform((val) => val.split(',').map((origin) => origin.trim())),
  // Optional: image uploads (Phase 6) are disabled with a clear error until these are set.
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  // Redis (Phase 8) — backs the BullMQ email queue.
  REDIS_URL: z.string().default('redis://localhost:6379'),
  // Stripe (Phase 9) — payments are disabled with a clear error until these are set.
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  // Max requests per 15-minute window on /auth/* (register/login/refresh/etc). Overridden
  // much higher in server/.env.e2e — a single E2E run legitimately makes more than 10 auth
  // requests (one per test's throwaway user), which would otherwise trip this in production's
  // intended per-IP brute-force protection.
  AUTH_RATE_LIMIT: z.coerce.number().int().positive().default(10),
});

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error('Invalid environment variables:');
    console.error(parsed.error.flatten().fieldErrors);
    process.exit(1);
  }

  return parsed.data;
}

export const env = loadEnv();
