import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import * as publicService from './public.service';
import {
  courseSlugParamSchema,
  listPublicCoursesQuerySchema,
  listPublicQuerySchema,
} from './public.validation';

export async function getHome(_req: Request, res: Response): Promise<void> {
  const data = await publicService.getPublicHome();
  res.status(200).json({
    success: true,
    message: 'Home content fetched successfully.',
    data,
  });
}

export async function listServices(req: Request, res: Response): Promise<void> {
  const parsed = listPublicQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(
      'Invalid query parameters.',
      400,
      'VALIDATION_ERROR',
      parsed.error.flatten().fieldErrors,
    );
  }

  const result = await publicService.listPublicServices(parsed.data);
  res.status(200).json({
    success: true,
    message: 'Services fetched successfully.',
    data: { services: result.services },
    meta: result.meta,
  });
}

export async function getService(req: Request, res: Response): Promise<void> {
  const service = await publicService.getPublicServiceById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Service fetched successfully.',
    data: { service },
  });
}

export async function listLawyers(req: Request, res: Response): Promise<void> {
  const parsed = listPublicQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(
      'Invalid query parameters.',
      400,
      'VALIDATION_ERROR',
      parsed.error.flatten().fieldErrors,
    );
  }

  const result = await publicService.listPublicLawyers(parsed.data);
  res.status(200).json({
    success: true,
    message: 'Lawyers fetched successfully.',
    data: { lawyers: result.lawyers },
    meta: result.meta,
  });
}

export async function getLawyer(req: Request, res: Response): Promise<void> {
  const lawyer = await publicService.getPublicLawyerById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Lawyer fetched successfully.',
    data: { lawyer },
  });
}

export async function listCourses(req: Request, res: Response): Promise<void> {
  const parsed = listPublicCoursesQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(
      'Invalid query parameters.',
      400,
      'VALIDATION_ERROR',
      parsed.error.flatten().fieldErrors,
    );
  }

  const result = await publicService.listPublicCourses(parsed.data);
  res.status(200).json({
    success: true,
    message: 'Courses fetched successfully.',
    data: { courses: result.courses },
    meta: result.meta,
  });
}

export async function getCourseBySlug(req: Request, res: Response): Promise<void> {
  const parsedSlug = courseSlugParamSchema.safeParse(String(req.params.slug));
  if (!parsedSlug.success) {
    throw new AppError('Invalid course slug.', 400, 'INVALID_SLUG');
  }

  const result = await publicService.getPublicCourseBySlug(parsedSlug.data);
  res.status(200).json({
    success: true,
    message: 'Course details fetched successfully.',
    data: result,
  });
}
