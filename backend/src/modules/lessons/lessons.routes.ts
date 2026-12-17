import { Router } from 'express';
import { requireActiveStudent, requireAdmin, requireAuth } from '../../middlewares/auth';
import { uploadSingleFile } from '../../middlewares/upload';
import { validateBody } from '../../middlewares/validate';
import * as lessonsController from './lessons.controller';
import {
  createLessonSchema,
  updateLessonSchema,
  uploadAttachmentBodySchema,
} from './lessons.validation';

export const adminCourseLessonsRouter = Router({ mergeParams: true });
adminCourseLessonsRouter.use(requireAuth, requireAdmin);
adminCourseLessonsRouter.get('/', lessonsController.listCourseLessons);
adminCourseLessonsRouter.post(
  '/',
  validateBody(createLessonSchema),
  lessonsController.createLesson,
);

export const adminLessonsRouter = Router();
adminLessonsRouter.use(requireAuth, requireAdmin);
adminLessonsRouter.get('/:id', lessonsController.getLesson);
adminLessonsRouter.patch('/:id', validateBody(updateLessonSchema), lessonsController.updateLesson);
adminLessonsRouter.delete('/:id', lessonsController.deleteLesson);
adminLessonsRouter.post(
  '/:id/video',
  uploadSingleFile('video', 'video'),
  lessonsController.uploadVideo,
);
adminLessonsRouter.get('/:id/video', lessonsController.previewAdminVideo);
adminLessonsRouter.delete('/:id/video', lessonsController.deleteVideo);
adminLessonsRouter.post(
  '/:id/files',
  uploadSingleFile('document', 'file'),
  validateBody(uploadAttachmentBodySchema),
  lessonsController.uploadAttachment,
);
adminLessonsRouter.get('/:id/files/:fileId', lessonsController.previewAdminAttachment);
adminLessonsRouter.delete('/:id/files/:fileId', lessonsController.deleteAttachment);

export const studentLessonMediaRouter = Router();
studentLessonMediaRouter.use(requireAuth, requireActiveStudent);
studentLessonMediaRouter.get('/:lessonId/video', lessonsController.streamStudentVideo);
studentLessonMediaRouter.get('/:lessonId/files/:fileId', lessonsController.downloadStudentAttachment);
