import { z } from 'zod';
import {
  bilingualTextInputSchema,
  parseBooleanInput,
} from '../../utils/validation';

export const createServiceSchema = z
  .object({
    title: bilingualTextInputSchema,
    description: bilingualTextInputSchema,
    isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional().default(false),
    displayOrder: z.coerce.number().int().min(0).optional().default(0),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional().default(true),
  })
  .strict();

export const updateServiceSchema = z
  .object({
    title: bilingualTextInputSchema.optional(),
    description: bilingualTextInputSchema.optional(),
    isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional(),
    displayOrder: z.coerce.number().int().min(0).optional(),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional(),
    removeImage: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  })
  .strict();

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
