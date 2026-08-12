import { z } from 'zod';

// Mirrors server/src/validators/address.validators.ts (hand-kept in sync, see the note
// in authSchemas.ts).
export const addressSchema = z.object({
  line1: z.string().min(1, 'Address line 1 is required').max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.string().min(1, 'State is required').max(100),
  postalCode: z.string().min(1, 'Postal code is required').max(20),
  country: z.string().min(1, 'Country is required').max(100),
});

export type AddressFormValues = z.infer<typeof addressSchema>;
