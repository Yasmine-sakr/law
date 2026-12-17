import type { Request, Response } from 'express';
import * as studentService from './student.service';

export async function getProfile(req: Request, res: Response): Promise<void> {
  const student = await studentService.getStudentProfile(req.user!.id);
  res.status(200).json({
    success: true,
    message: 'Student profile fetched successfully.',
    data: { student },
  });
}

export async function listCourses(req: Request, res: Response): Promise<void> {
  const courses = await studentService.listStudentEnrolledCourses(req.user!.id);
  res.status(200).json({
    success: true,
    message: 'Enrolled courses fetched successfully.',
    data: { courses },
  });
}

export async function getCourseDetails(req: Request, res: Response): Promise<void> {
  const result = await studentService.getStudentEnrolledCourseDetails(
    req.user!.id,
    String(req.params.courseId),
  );
  res.status(200).json({
    success: true,
    message: 'Course details fetched successfully.',
    data: result,
  });
}

export async function getLessonDetails(req: Request, res: Response): Promise<void> {
  const lesson = await studentService.getStudentLessonDetails(
    req.user!.id,
    String(req.params.lessonId),
  );
  res.status(200).json({
    success: true,
    message: 'Lesson details fetched successfully.',
    data: { lesson },
  });
}
