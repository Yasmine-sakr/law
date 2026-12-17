import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import * as enrollmentsService from './enrollments.service';
import {
  listEnrollmentsQuerySchema,
  type CreateEnrollmentInput,
  type UpdateEnrollmentInput,
} from './enrollments.validation';

export async function createEnrollment(req: Request, res: Response): Promise<void> {
  const enrollment = await enrollmentsService.enrollStudentInCourse(
    req.user!.id,
    req.body as CreateEnrollmentInput,
  );
  res.status(201).json({
    success: true,
    message: 'Student enrolled in course successfully.',
    data: { enrollment },
  });
}

export async function listEnrollments(req: Request, res: Response): Promise<void> {
  const parsed = listEnrollmentsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(
      'Invalid query parameters.',
      400,
      'VALIDATION_ERROR',
      parsed.error.flatten().fieldErrors,
    );
  }

  const enrollments = await enrollmentsService.listAdminEnrollments(parsed.data);
  res.status(200).json({
    success: true,
    message: 'Enrollments fetched successfully.',
    data: { enrollments },
  });
}

export async function listStudentEnrollments(req: Request, res: Response): Promise<void> {
  const enrollments = await enrollmentsService.listStudentEnrollments(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Student enrollments fetched successfully.',
    data: { enrollments },
  });
}

export async function getEnrollment(req: Request, res: Response): Promise<void> {
  const enrollment = await enrollmentsService.getAdminEnrollmentById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Enrollment fetched successfully.',
    data: { enrollment },
  });
}

export async function updateEnrollment(req: Request, res: Response): Promise<void> {
  const enrollment = await enrollmentsService.updateEnrollment(
    String(req.params.id),
    req.body as UpdateEnrollmentInput,
  );
  res.status(200).json({
    success: true,
    message:
      enrollment.status === 'revoked'
        ? 'Enrollment revoked successfully.'
        : 'Enrollment updated successfully.',
    data: { enrollment },
  });
}
