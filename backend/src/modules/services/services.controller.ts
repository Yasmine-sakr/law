import { Request, Response } from 'express';
import * as servicesService from './services.service';
import type { CreateServiceInput, UpdateServiceInput } from './services.validation';

export async function listServices(_req: Request, res: Response): Promise<void> {
  const services = await servicesService.listAdminServices();
  res.status(200).json({
    success: true,
    message: 'Services fetched successfully.',
    data: { services },
  });
}

export async function createService(req: Request, res: Response): Promise<void> {
  const service = await servicesService.createService(
    req.body as CreateServiceInput,
    req.file,
  );
  res.status(201).json({
    success: true,
    message: 'Service created successfully.',
    data: { service },
  });
}

export async function updateService(req: Request, res: Response): Promise<void> {
  const service = await servicesService.updateService(
    String(req.params.id),
    req.body as UpdateServiceInput,
    req.file,
  );
  res.status(200).json({
    success: true,
    message: 'Service updated successfully.',
    data: { service },
  });
}

export async function deleteService(req: Request, res: Response): Promise<void> {
  await servicesService.deleteService(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Service deleted successfully.',
    data: null,
  });
}
