import { z } from 'zod';

export const listStudentsQuerySchema = z
  .object({
    approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
    isActive: z.enum(['true', 'false']).optional(),
    search: z.string().trim().max(100).optional(),
  })
  .strict();

export const updateStudentApprovalSchema = z
  .object({
    approvalStatus: z.enum(['approved', 'rejected']),
  })
  .strict();

export const updateStudentActivationSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export type ListStudentsQuery = z.infer<typeof listStudentsQuerySchema>;
export type UpdateStudentApprovalInput = z.infer<typeof updateStudentApprovalSchema>;
export type UpdateStudentActivationInput = z.infer<typeof updateStudentActivationSchema>;
