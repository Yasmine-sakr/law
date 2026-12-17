import { Service, type IService } from '../../models/Service';
import { storageService, type StoredFileMeta } from '../../services/storage';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type { CreateServiceInput, UpdateServiceInput } from './services.validation';

export async function listAdminServices(): Promise<IService[]> {
  return Service.find().sort({ displayOrder: 1, createdAt: -1 });
}

export async function createService(
  input: CreateServiceInput,
  file?: Express.Multer.File,
): Promise<IService> {
  let uploadedImage: StoredFileMeta | undefined;

  if (file) {
    uploadedImage = await storageService.save(
      {
        buffer: file.buffer,
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
      },
      'public',
    );
  }

  try {
    return await Service.create({
      title: input.title,
      description: input.description,
      ...(uploadedImage ? { image: uploadedImage } : {}),
      isFeatured: input.isFeatured,
      displayOrder: input.displayOrder,
      isPublished: input.isPublished,
    });
  } catch (error) {
    if (uploadedImage) {
      await storageService.delete(uploadedImage.storageKey, 'public').catch(() => undefined);
    }
    throw error;
  }
}

export async function updateService(
  id: string,
  input: UpdateServiceInput,
  file?: Express.Multer.File,
): Promise<IService> {
  assertValidObjectId(id, 'service');

  const existing = await Service.findById(id);
  if (!existing) {
    throw new AppError('Service not found.', 404, 'NOT_FOUND');
  }

  const oldStorageKey = existing.image?.storageKey;
  let newUploadedImage: StoredFileMeta | undefined;

  if (file) {
    newUploadedImage = await storageService.save(
      {
        buffer: file.buffer,
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
      },
      'public',
    );
  }

  try {
    if (input.title !== undefined) existing.title = input.title;
    if (input.description !== undefined) existing.description = input.description;
    if (input.isFeatured !== undefined) existing.isFeatured = input.isFeatured;
    if (input.displayOrder !== undefined) existing.displayOrder = input.displayOrder;
    if (input.isPublished !== undefined) existing.isPublished = input.isPublished;

    if (newUploadedImage) {
      existing.image = newUploadedImage;
    } else if (input.removeImage) {
      existing.image = undefined;
    }

    await existing.save();

    if ((newUploadedImage || input.removeImage) && oldStorageKey) {
      await storageService.delete(oldStorageKey, 'public').catch(() => undefined);
    }

    return existing;
  } catch (error) {
    if (newUploadedImage) {
      await storageService.delete(newUploadedImage.storageKey, 'public').catch(() => undefined);
    }
    throw error;
  }
}

export async function deleteService(id: string): Promise<void> {
  assertValidObjectId(id, 'service');

  const deleted = await Service.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Service not found.', 404, 'NOT_FOUND');
  }

  if (deleted.image?.storageKey) {
    await storageService.delete(deleted.image.storageKey, 'public').catch(() => undefined);
  }
}
