import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import * as studentsService from './students.service';
import {
  listStudentsQuerySchema,
  type UpdateStudentActivationInput,
  type UpdateStudentApprovalInput,
} from './students.validation';

export async function listStudents(req: Request, res: Response): Promise<void> {
  const parsed = listStudentsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(
      'Invalid query parameters.',
      400,
      'VALIDATION_ERROR',
      parsed.error.flatten().fieldErrors,
    );
  }

  const students = await studentsService.listAdminStudents(parsed.data);
  res.status(200).json({
    success: true,
    message: 'Students fetched successfully.',
    data: { students },
  });
}

export async function getStudent(req: Request, res: Response): Promise<void> {
  const student = await studentsService.getAdminStudentById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Student fetched successfully.',
    data: { student },
  });
}

export async function updateApproval(req: Request, res: Response): Promise<void> {
  const student = await studentsService.updateStudentApproval(
    String(req.params.id),
    req.user!.id,
    req.body as UpdateStudentApprovalInput,
  );
  res.status(200).json({
    success: true,
    message: `Student ${student.approvalStatus} successfully.`,
    data: { student },
  });
}

export async function updateActivation(req: Request, res: Response): Promise<void> {
  const student = await studentsService.updateStudentActivation(
    String(req.params.id),
    req.body as UpdateStudentActivationInput,
  );
  res.status(200).json({
    success: true,
    message: student.isActive
      ? 'Student activated successfully.'
      : 'Student deactivated successfully.',
    data: { student },
  });
}
