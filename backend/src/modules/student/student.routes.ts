import { Router } from 'express';
import { requireActiveStudent, requireAuth } from '../../middlewares/auth';
import * as studentController from './student.controller';

export const studentRouter = Router();

studentRouter.use(requireAuth, requireActiveStudent);

studentRouter.get('/profile', studentController.getProfile);
studentRouter.get('/courses', studentController.listCourses);
studentRouter.get('/courses/:courseId', studentController.getCourseDetails);
studentRouter.get('/lessons/:lessonId', studentController.getLessonDetails);
