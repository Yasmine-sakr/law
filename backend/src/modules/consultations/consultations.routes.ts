import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAdmin, requireAuth } from '../../middlewares/auth';
import { validateBody } from '../../middlewares/validate';
import * as consultationsController from './consultations.controller';
import {
  createPublicConsultationSchema,
  updateConsultationSchema,
} from './consultations.validation';

const publicConsultationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many consultation requests. Please try again later.',
    },
  },
});

export const publicConsultationsRouter = Router();
publicConsultationsRouter.post(
  '/',
  publicConsultationLimiter,
  validateBody(createPublicConsultationSchema),
  consultationsController.submitConsultation,
);

export const adminConsultationsRouter = Router();
adminConsultationsRouter.use(requireAuth, requireAdmin);
adminConsultationsRouter.get('/', consultationsController.listConsultations);
adminConsultationsRouter.get('/:id', consultationsController.getConsultation);
adminConsultationsRouter.patch(
  '/:id',
  validateBody(updateConsultationSchema),
  consultationsController.updateConsultation,
);
