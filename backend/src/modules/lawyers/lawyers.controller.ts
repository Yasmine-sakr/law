import { Request, Response } from 'express';
import * as lawyersService from './lawyers.service';
import type { CreateLawyerInput, UpdateLawyerInput } from './lawyers.validation';

export async function listLawyers(_req: Request, res: Response): Promise<void> {
  const lawyers = await lawyersService.listAdminLawyers();
  res.status(200).json({
    success: true,
    message: 'Lawyers fetched successfully.',
    data: { lawyers },
  });
}

export async function getLawyer(req: Request, res: Response): Promise<void> {
  const lawyer = await lawyersService.getAdminLawyerById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Lawyer fetched successfully.',
    data: { lawyer },
  });
}

export async function createLawyer(req: Request, res: Response): Promise<void> {
  const lawyer = await lawyersService.createLawyer(
    req.body as CreateLawyerInput,
    req.file,
  );
  res.status(201).json({
    success: true,
    message: 'Lawyer profile created successfully.',
    data: { lawyer },
  });
}

export async function updateLawyer(req: Request, res: Response): Promise<void> {
  const lawyer = await lawyersService.updateLawyer(
    String(req.params.id),
    req.body as UpdateLawyerInput,
    req.file,
  );
  res.status(200).json({
    success: true,
    message: 'Lawyer profile updated successfully.',
    data: { lawyer },
  });
}

export async function deleteLawyer(req: Request, res: Response): Promise<void> {
  await lawyersService.deleteLawyer(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Lawyer profile deleted successfully.',
    data: null,
  });
}
