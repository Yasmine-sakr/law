import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth';
import { uploadSingleFile } from '../../middlewares/upload';
import { validateBody } from '../../middlewares/validate';
import * as coursesController from './courses.controller';
import { createCourseSchema, updateCourseSchema } from './courses.validation';

export const adminCoursesRouter = Router();

adminCoursesRouter.use(requireAuth, requireAdmin);

adminCoursesRouter.get('/', coursesController.listCourses);
adminCoursesRouter.get('/:id', coursesController.getCourse);
adminCoursesRouter.post(
  '/',
  uploadSingleFile('image', 'thumbnail'),
  validateBody(createCourseSchema),
  coursesController.createCourse,
);
adminCoursesRouter.patch(
  '/:id',
  uploadSingleFile('image', 'thumbnail'),
  validateBody(updateCourseSchema),
  coursesController.updateCourse,
);
adminCoursesRouter.delete('/:id', coursesController.deleteCourse);
