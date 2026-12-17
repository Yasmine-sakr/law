import { z } from 'zod';
import {
  bilingualTextInputSchema,
  parseBooleanInput,
} from '../../utils/validation';

export const createLessonSchema = z
  .object({
    title: bilingualTextInputSchema,
    description: bilingualTextInputSchema.optional(),
    order: z.coerce.number().int().min(1, 'Lesson order must be at least 1.'),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional().default(true),
  })
  .strict();

export const updateLessonSchema = z
  .object({
    title: bilingualTextInputSchema.optional(),
    description: bilingualTextInputSchema.optional(),
    order: z.coerce.number().int().min(1, 'Lesson order must be at least 1.').optional(),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  })
  .strict();

export const uploadAttachmentBodySchema = z
  .object({
    title: bilingualTextInputSchema.optional(),
  })
  .strict();

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
export type UploadAttachmentBodyInput = z.infer<typeof uploadAttachmentBodySchema>;
