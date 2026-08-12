import { z } from 'zod';

export const createAddressSchema = z.object({
  line1: z.string().min(1, 'line1 is required').max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1, 'city is required').max(100),
  state: z.string().min(1, 'state is required').max(100),
  postalCode: z.string().min(1, 'postalCode is required').max(20),
  country: z.string().min(1, 'country is required').max(100),
  isDefault: z.boolean().default(false),
});

export const updateAddressSchema = createAddressSchema.partial();

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
