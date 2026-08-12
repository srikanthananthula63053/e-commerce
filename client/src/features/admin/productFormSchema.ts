import { z } from 'zod';

export const productFormSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  description: z.string().max(5000).optional(),
  price: z.coerce.number().nonnegative('Price must be 0 or more'),
  sku: z.string().min(1, 'SKU is required').max(64),
  stock: z.coerce.number().int().nonnegative('Stock must be 0 or more'),
  categoryId: z.string().uuid('Pick a category'),
  imageUrl: z.union([z.string().url(), z.literal('')]).optional(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
