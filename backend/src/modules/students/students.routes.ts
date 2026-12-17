import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth';
import { validateBody } from '../../middlewares/validate';
import * as studentsController from './students.controller';
import { listStudentEnrollments } from '../enrollments/enrollments.controller';
import {
  updateStudentActivationSchema,
  updateStudentApprovalSchema,
} from './students.validation';

export const adminStudentsRouter = Router();

adminStudentsRouter.use(requireAuth, requireAdmin);

adminStudentsRouter.get('/', studentsController.listStudents);
adminStudentsRouter.get('/:id', studentsController.getStudent);
adminStudentsRouter.get('/:id/enrollments', listStudentEnrollments);
adminStudentsRouter.patch(
  '/:id/approval',
  validateBody(updateStudentApprovalSchema),
  studentsController.updateApproval,
);
adminStudentsRouter.patch(
  '/:id/activation',
  validateBody(updateStudentActivationSchema),
  studentsController.updateActivation,
);
