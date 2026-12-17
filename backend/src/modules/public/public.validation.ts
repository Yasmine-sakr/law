import { z } from 'zod';

export const listPublicQuerySchema = z
  .object({
    featured: z.enum(['true', 'false']).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  })
  .strict();

export const listPublicCoursesQuerySchema = z
  .object({
    pricingType: z.enum(['free', 'paid']).optional(),
    featured: z.enum(['true', 'false']).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  })
  .strict();

export const courseSlugParamSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9-]+$/, 'Invalid course slug.');

export type ListPublicQuery = z.infer<typeof listPublicQuerySchema>;
export type ListPublicCoursesQuery = z.infer<typeof listPublicCoursesQuerySchema>;
