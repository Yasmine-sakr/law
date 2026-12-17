import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth';
import { uploadSingleFile } from '../../middlewares/upload';
import { validateBody } from '../../middlewares/validate';
import * as servicesController from './services.controller';
import { createServiceSchema, updateServiceSchema } from './services.validation';

export const adminServicesRouter = Router();

adminServicesRouter.use(requireAuth, requireAdmin);

adminServicesRouter.get('/', servicesController.listServices);
adminServicesRouter.post(
  '/',
  uploadSingleFile('image', 'image'),
  validateBody(createServiceSchema),
  servicesController.createService,
);
adminServicesRouter.patch(
  '/:id',
  uploadSingleFile('image', 'image'),
  validateBody(updateServiceSchema),
  servicesController.updateService,
);
adminServicesRouter.delete('/:id', servicesController.deleteService);
