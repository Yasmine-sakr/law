import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createPublicConsultationSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
    phone: z.string().trim().min(6, 'Phone number is too short.').max(30),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
    consultationType: z.string().trim().min(2, 'Consultation type is required.').max(100),
    preferredDate: z
      .string()
      .trim()
      .regex(ISO_DATE_REGEX, 'Preferred date must be in YYYY-MM-DD format.'),
    preferredTime: z
      .string()
      .trim()
      .regex(TIME_24H_REGEX, 'Preferred time must be in HH:MM (24-hour) format.'),
    description: z
      .string()
      .trim()
      .min(5, 'Please provide a brief description of at least 5 characters.')
      .max(2000),
  })
  .strict();

export const listConsultationsQuerySchema = z
  .object({
    status: z.enum(['pending', 'reviewed', 'contacted', 'closed']).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  })
  .strict();

export const updateConsultationSchema = z
  .object({
    status: z.enum(['pending', 'reviewed', 'contacted', 'closed']).optional(),
    adminNotes: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((val) => val.status !== undefined || val.adminNotes !== undefined, {
    message: 'At least status or adminNotes must be provided.',
  });

export type CreatePublicConsultationInput = z.infer<typeof createPublicConsultationSchema>;
export type ListConsultationsQuery = z.infer<typeof listConsultationsQuerySchema>;
export type UpdateConsultationInput = z.infer<typeof updateConsultationSchema>;
