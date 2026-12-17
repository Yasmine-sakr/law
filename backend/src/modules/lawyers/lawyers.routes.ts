import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth';
import { uploadSingleFile } from '../../middlewares/upload';
import { validateBody } from '../../middlewares/validate';
import * as lawyersController from './lawyers.controller';
import { createLawyerSchema, updateLawyerSchema } from './lawyers.validation';

export const adminLawyersRouter = Router();

adminLawyersRouter.use(requireAuth, requireAdmin);

adminLawyersRouter.get('/', lawyersController.listLawyers);
adminLawyersRouter.get('/:id', lawyersController.getLawyer);
adminLawyersRouter.post(
  '/',
  uploadSingleFile('image', 'profileImage'),
  validateBody(createLawyerSchema),
  lawyersController.createLawyer,
);
adminLawyersRouter.patch(
  '/:id',
  uploadSingleFile('image', 'profileImage'),
  validateBody(updateLawyerSchema),
  lawyersController.updateLawyer,
);
adminLawyersRouter.delete('/:id', lawyersController.deleteLawyer);
