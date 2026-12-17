import { z } from 'zod';
import {
  bilingualTextInputSchema,
  parseBooleanInput,
  parseJsonIfString,
} from '../../utils/validation';

const qualificationsSchema = z.preprocess(
  parseJsonIfString,
  z
    .object({
      ar: z.array(z.string().trim().min(1)).optional().default([]),
      en: z.array(z.string().trim().min(1)).optional().default([]),
    })
    .strict(),
);

export const createLawyerSchema = z
  .object({
    name: bilingualTextInputSchema,
    professionalTitle: bilingualTextInputSchema,
    bio: bilingualTextInputSchema,
    specialization: bilingualTextInputSchema,
    experienceYears: z.coerce.number().int().min(0).optional(),
    qualifications: qualificationsSchema.optional().default({ ar: [], en: [] }),
    isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional().default(false),
    displayOrder: z.coerce.number().int().min(0).optional().default(0),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional().default(true),
  })
  .strict();

export const updateLawyerSchema = z
  .object({
    name: bilingualTextInputSchema.optional(),
    professionalTitle: bilingualTextInputSchema.optional(),
    bio: bilingualTextInputSchema.optional(),
    specialization: bilingualTextInputSchema.optional(),
    experienceYears: z.coerce.number().int().min(0).optional(),
    qualifications: qualificationsSchema.optional(),
    isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional(),
    displayOrder: z.coerce.number().int().min(0).optional(),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional(),
    removeProfileImage: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  })
  .strict();

export type CreateLawyerInput = z.infer<typeof createLawyerSchema>;
export type UpdateLawyerInput = z.infer<typeof updateLawyerSchema>;
