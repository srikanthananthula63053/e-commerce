import { z } from 'zod';

const money = z.union([z.number(), z.string()]).pipe(z.coerce.number().nonnegative());

export const productImageInput = z.object({
  url: z.string().url(),
  position: z.number().int().nonnegative().default(0),
});

export const productVariantInput = z.object({
  name: z.string().min(1).max(50),
  value: z.string().min(1).max(50),
  stock: z.number().int().nonnegative().default(0),
  priceDelta: money.default(0),
});

export const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  description: z.string().max(5000).optional(),
  price: money,
  sku: z.string().min(1, 'SKU is required').max(64),
  stock: z.number().int().nonnegative().default(0),
  categoryId: z.string().uuid('categoryId must reference a category'),
  images: z.array(productImageInput).optional(),
  variants: z.array(productVariantInput).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  category: z.string().optional(), // category slug
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  inStock: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).default('newest'),
  q: z.string().trim().min(1).max(200).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
