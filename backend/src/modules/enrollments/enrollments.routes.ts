import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth';
import { validateBody } from '../../middlewares/validate';
import * as enrollmentsController from './enrollments.controller';
import {
  createEnrollmentSchema,
  updateEnrollmentSchema,
} from './enrollments.validation';

export const adminEnrollmentsRouter = Router();

adminEnrollmentsRouter.use(requireAuth, requireAdmin);

adminEnrollmentsRouter.get('/', enrollmentsController.listEnrollments);
adminEnrollmentsRouter.get('/:id', enrollmentsController.getEnrollment);
adminEnrollmentsRouter.post(
  '/',
  validateBody(createEnrollmentSchema),
  enrollmentsController.createEnrollment,
);
adminEnrollmentsRouter.patch(
  '/:id',
  validateBody(updateEnrollmentSchema),
  enrollmentsController.updateEnrollment,
);
