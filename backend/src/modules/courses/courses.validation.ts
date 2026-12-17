import mongoose from 'mongoose';
import { z } from 'zod';
import {
  bilingualTextInputSchema,
  parseBooleanInput,
} from '../../utils/validation';

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Slug must be at least 2 characters.')
  .max(120, 'Slug cannot exceed 120 characters.')
  .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.');

const optionalObjectIdSchema = z.preprocess(
  (val) => (val === '' || val === null ? undefined : val),
  z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: 'Invalid instructor ID.',
    })
    .optional(),
);

const optionalPriceSchema = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? undefined : val),
  z.coerce.number().min(0, 'Price cannot be negative.').optional(),
);

export const createCourseSchema = z
  .object({
    title: bilingualTextInputSchema,
    slug: slugSchema,
    description: bilingualTextInputSchema,
    instructorId: optionalObjectIdSchema,
    instructorName: bilingualTextInputSchema.optional(),
    duration: bilingualTextInputSchema.optional(),
    pricingType: z.enum(['free', 'paid']),
    price: optionalPriceSchema,
    currency: z.string().trim().toUpperCase().min(3).max(5).optional().default('EGP'),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional().default(false),
    isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional().default(false),
  })
  .strict()
  .refine((data) => !(data.pricingType === 'free' && data.price !== undefined && data.price > 0), {
    message: 'Free courses cannot have a positive price.',
    path: ['price'],
  });

export const updateCourseSchema = z
  .object({
    title: bilingualTextInputSchema.optional(),
    slug: slugSchema.optional(),
    description: bilingualTextInputSchema.optional(),
    instructorId: z
      .union([
        z.literal(null),
        z.literal(''),
        z
          .string()
          .trim()
          .refine((val) => mongoose.Types.ObjectId.isValid(val), {
            message: 'Invalid instructor ID.',
          }),
      ])
      .optional(),
    instructorName: bilingualTextInputSchema.optional(),
    duration: bilingualTextInputSchema.optional(),
    pricingType: z.enum(['free', 'paid']).optional(),
    price: optionalPriceSchema,
    currency: z.string().trim().toUpperCase().min(3).max(5).optional(),
    isPublished: z.preprocess(parseBooleanInput, z.boolean()).optional(),
    isFeatured: z.preprocess(parseBooleanInput, z.boolean()).optional(),
    removeThumbnail: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  })
  .strict()
  .refine((data) => !(data.pricingType === 'free' && data.price !== undefined && data.price > 0), {
    message: 'Free courses cannot have a positive price.',
    path: ['price'],
  });

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
