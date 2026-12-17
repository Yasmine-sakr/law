import { Lawyer, type ILawyer } from '../../models/Lawyer';
import { storageService, type StoredFileMeta } from '../../services/storage';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type { CreateLawyerInput, UpdateLawyerInput } from './lawyers.validation';

export async function listAdminLawyers(): Promise<ILawyer[]> {
  return Lawyer.find().sort({ displayOrder: 1, createdAt: -1 });
}

export async function getAdminLawyerById(id: string): Promise<ILawyer> {
  assertValidObjectId(id, 'lawyer');
  const lawyer = await Lawyer.findById(id);
  if (!lawyer) {
    throw new AppError('Lawyer profile not found.', 404, 'NOT_FOUND');
  }
  return lawyer;
}

export async function createLawyer(
  input: CreateLawyerInput,
  file?: Express.Multer.File,
): Promise<ILawyer> {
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
    return await Lawyer.create({
      name: input.name,
      professionalTitle: input.professionalTitle,
      bio: input.bio,
      specialization: input.specialization,
      ...(input.experienceYears !== undefined ? { experienceYears: input.experienceYears } : {}),
      qualifications: input.qualifications,
      ...(uploadedImage ? { profileImage: uploadedImage } : {}),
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

export async function updateLawyer(
  id: string,
  input: UpdateLawyerInput,
  file?: Express.Multer.File,
): Promise<ILawyer> {
  assertValidObjectId(id, 'lawyer');

  const existing = await Lawyer.findById(id);
  if (!existing) {
    throw new AppError('Lawyer profile not found.', 404, 'NOT_FOUND');
  }

  const oldStorageKey = existing.profileImage?.storageKey;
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
    if (input.name !== undefined) existing.name = input.name;
    if (input.professionalTitle !== undefined) existing.professionalTitle = input.professionalTitle;
    if (input.bio !== undefined) existing.bio = input.bio;
    if (input.specialization !== undefined) existing.specialization = input.specialization;
    if (input.experienceYears !== undefined) existing.experienceYears = input.experienceYears;
    if (input.qualifications !== undefined) existing.qualifications = input.qualifications;
    if (input.isFeatured !== undefined) existing.isFeatured = input.isFeatured;
    if (input.displayOrder !== undefined) existing.displayOrder = input.displayOrder;
    if (input.isPublished !== undefined) existing.isPublished = input.isPublished;

    if (newUploadedImage) {
      existing.profileImage = newUploadedImage;
    } else if (input.removeProfileImage) {
      existing.profileImage = undefined;
    }

    await existing.save();

    if ((newUploadedImage || input.removeProfileImage) && oldStorageKey) {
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

export async function deleteLawyer(id: string): Promise<void> {
  assertValidObjectId(id, 'lawyer');

  const deleted = await Lawyer.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Lawyer profile not found.', 404, 'NOT_FOUND');
  }

  if (deleted.profileImage?.storageKey) {
    await storageService.delete(deleted.profileImage.storageKey, 'public').catch(() => undefined);
  }
}
