import { Request, Response } from 'express';
import * as coursesService from './courses.service';
import type { CreateCourseInput, UpdateCourseInput } from './courses.validation';

export async function listCourses(_req: Request, res: Response): Promise<void> {
  const courses = await coursesService.listAdminCourses();
  res.status(200).json({
    success: true,
    message: 'Courses fetched successfully.',
    data: { courses },
  });
}

export async function getCourse(req: Request, res: Response): Promise<void> {
  const course = await coursesService.getAdminCourseById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Course fetched successfully.',
    data: { course },
  });
}

export async function createCourse(req: Request, res: Response): Promise<void> {
  const course = await coursesService.createCourse(
    req.body as CreateCourseInput,
    req.file,
  );
  res.status(201).json({
    success: true,
    message: 'Course created successfully.',
    data: { course },
  });
}

export async function updateCourse(req: Request, res: Response): Promise<void> {
  const course = await coursesService.updateCourse(
    String(req.params.id),
    req.body as UpdateCourseInput,
    req.file,
  );
  res.status(200).json({
    success: true,
    message: 'Course updated successfully.',
    data: { course },
  });
}

export async function deleteCourse(req: Request, res: Response): Promise<void> {
  await coursesService.deleteCourse(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Course deleted successfully.',
    data: null,
  });
}
