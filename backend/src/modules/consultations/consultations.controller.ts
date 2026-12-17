import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import * as consultationsService from './consultations.service';
import {
  listConsultationsQuerySchema,
  type CreatePublicConsultationInput,
  type UpdateConsultationInput,
} from './consultations.validation';

export async function submitConsultation(req: Request, res: Response): Promise<void> {
  const consultation = await consultationsService.submitPublicConsultation(
    req.body as CreatePublicConsultationInput,
  );
  res.status(201).json({
    success: true,
    message: 'Consultation request submitted successfully. Our office will review and contact you.',
    data: { consultation },
  });
}

export async function listConsultations(req: Request, res: Response): Promise<void> {
  const parsed = listConsultationsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(
      'Invalid query parameters.',
      400,
      'VALIDATION_ERROR',
      parsed.error.flatten().fieldErrors,
    );
  }

  const result = await consultationsService.listAdminConsultations(parsed.data);
  res.status(200).json({
    success: true,
    message: 'Consultation requests fetched successfully.',
    data: { consultations: result.consultations },
    meta: result.meta,
  });
}

export async function getConsultation(req: Request, res: Response): Promise<void> {
  const consultation = await consultationsService.getAdminConsultationById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Consultation request fetched successfully.',
    data: { consultation },
  });
}

export async function updateConsultation(req: Request, res: Response): Promise<void> {
  const consultation = await consultationsService.updateAdminConsultation(
    String(req.params.id),
    req.body as UpdateConsultationInput,
  );
  res.status(200).json({
    success: true,
    message: 'Consultation request updated successfully.',
    data: { consultation },
  });
}
