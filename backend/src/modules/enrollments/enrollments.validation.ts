import mongoose from 'mongoose';
import { z } from 'zod';

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid ID format.',
  });

export const createEnrollmentSchema = z
  .object({
    studentId: objectIdSchema,
    courseId: objectIdSchema,
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export const listEnrollmentsQuerySchema = z
  .object({
    studentId: objectIdSchema.optional(),
    courseId: objectIdSchema.optional(),
    status: z.enum(['active', 'revoked']).optional(),
    search: z.string().trim().max(100).optional(),
  })
  .strict();

export const updateEnrollmentSchema = z
  .object({
    status: z.enum(['active', 'revoked']).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((val) => val.status !== undefined || val.notes !== undefined, {
    message: 'At least status or notes must be provided.',
  });

export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;
export type ListEnrollmentsQuery = z.infer<typeof listEnrollmentsQuerySchema>;
export type UpdateEnrollmentInput = z.infer<typeof updateEnrollmentSchema>;
