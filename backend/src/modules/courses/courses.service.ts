import mongoose from 'mongoose';
import { Course, type ICourse } from '../../models/Course';
import { Enrollment } from '../../models/Enrollment';
import { Lawyer } from '../../models/Lawyer';
import { Lesson } from '../../models/Lesson';
import { storageService, type StoredFileMeta } from '../../services/storage';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type { CreateCourseInput, UpdateCourseInput } from './courses.validation';

async function assertInstructorExists(instructorId: string): Promise<void> {
  const exists = await Lawyer.exists({ _id: instructorId });
  if (!exists) {
    throw new AppError('Selected instructor lawyer profile does not exist.', 400, 'INVALID_INSTRUCTOR');
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

export async function listAdminCourses(): Promise<ICourse[]> {
  return Course.find()
    .populate('instructorId', 'name professionalTitle')
    .sort({ createdAt: -1 });
}

export async function getAdminCourseById(id: string): Promise<ICourse> {
  assertValidObjectId(id, 'course');
  const course = await Course.findById(id).populate('instructorId', 'name professionalTitle');
  if (!course) {
    throw new AppError('Course not found.', 404, 'NOT_FOUND');
  }
  return course;
}

export async function createCourse(
  input: CreateCourseInput,
  file?: Express.Multer.File,
): Promise<ICourse> {
  if (input.instructorId) {
    await assertInstructorExists(input.instructorId);
  }

  let uploadedThumbnail: StoredFileMeta | undefined;
  if (file) {
    uploadedThumbnail = await storageService.save(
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
    return await Course.create({
      title: input.title,
      slug: input.slug,
      description: input.description,
      ...(uploadedThumbnail ? { thumbnail: uploadedThumbnail } : {}),
      ...(input.instructorId ? { instructorId: new mongoose.Types.ObjectId(input.instructorId) } : {}),
      ...(input.instructorName ? { instructorName: input.instructorName } : {}),
      ...(input.duration ? { duration: input.duration } : {}),
      pricingType: input.pricingType,
      ...(input.pricingType === 'paid' && input.price !== undefined ? { price: input.price } : {}),
      currency: input.currency,
      isPublished: input.isPublished,
      isFeatured: input.isFeatured,
    });
  } catch (error) {
    if (uploadedThumbnail) {
      await storageService.delete(uploadedThumbnail.storageKey, 'public').catch(() => undefined);
    }
    if (isDuplicateKeyError(error)) {
      throw new AppError('A course with this slug already exists.', 409, 'DUPLICATE_SLUG');
    }
    throw error;
  }
}

export async function updateCourse(
  id: string,
  input: UpdateCourseInput,
  file?: Express.Multer.File,
): Promise<ICourse> {
  assertValidObjectId(id, 'course');

  const existing = await Course.findById(id);
  if (!existing) {
    throw new AppError('Course not found.', 404, 'NOT_FOUND');
  }

  if (typeof input.instructorId === 'string' && input.instructorId.length > 0) {
    await assertInstructorExists(input.instructorId);
  }

  const effectivePricingType = input.pricingType ?? existing.pricingType;
  if (effectivePricingType === 'free' && input.price !== undefined && input.price > 0) {
    throw new AppError('Free courses cannot have a positive price.', 400, 'VALIDATION_ERROR');
  }

  const oldThumbnailKey = existing.thumbnail?.storageKey;
  let newThumbnail: StoredFileMeta | undefined;

  if (file) {
    newThumbnail = await storageService.save(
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
    if (input.slug !== undefined) existing.slug = input.slug;
    if (input.description !== undefined) existing.description = input.description;
    if (input.instructorId === null || input.instructorId === '') {
      existing.instructorId = undefined;
    } else if (input.instructorId !== undefined) {
      existing.instructorId = new mongoose.Types.ObjectId(input.instructorId);
    }
    if (input.instructorName !== undefined) existing.instructorName = input.instructorName;
    if (input.duration !== undefined) existing.duration = input.duration;
    if (input.pricingType !== undefined) {
      existing.pricingType = input.pricingType;
      if (input.pricingType === 'free') {
        existing.price = undefined;
      }
    }
    if (input.price !== undefined && effectivePricingType === 'paid') {
      existing.price = input.price;
    }
    if (input.currency !== undefined) existing.currency = input.currency;
    if (input.isPublished !== undefined) existing.isPublished = input.isPublished;
    if (input.isFeatured !== undefined) existing.isFeatured = input.isFeatured;

    if (newThumbnail) {
      existing.thumbnail = newThumbnail;
    } else if (input.removeThumbnail) {
      existing.thumbnail = undefined;
    }

    await existing.save();

    if ((newThumbnail || input.removeThumbnail) && oldThumbnailKey) {
      await storageService.delete(oldThumbnailKey, 'public').catch(() => undefined);
    }

    return existing;
  } catch (error) {
    if (newThumbnail) {
      await storageService.delete(newThumbnail.storageKey, 'public').catch(() => undefined);
    }
    if (isDuplicateKeyError(error)) {
      throw new AppError('A course with this slug already exists.', 409, 'DUPLICATE_SLUG');
    }
    throw error;
  }
}

export async function deleteCourse(id: string): Promise<void> {
  assertValidObjectId(id, 'course');

  const course = await Course.findById(id);
  if (!course) {
    throw new AppError('Course not found.', 404, 'NOT_FOUND');
  }

  const hasEnrollments = await Enrollment.exists({ courseId: id });
  if (hasEnrollments) {
    throw new AppError(
      'Cannot delete a course that has student enrollments.',
      409,
      'COURSE_HAS_ENROLLMENTS',
    );
  }

  const lessons = await Lesson.find({ courseId: id });
  for (const lesson of lessons) {
    if (lesson.sampleVideo?.storageKey) {
      await storageService.delete(lesson.sampleVideo.storageKey, 'lessons').catch(() => undefined);
    }
    for (const attachment of lesson.attachments ?? []) {
      await storageService.delete(attachment.storageKey, 'lessons').catch(() => undefined);
    }
  }
  if (lessons.length > 0) {
    await Lesson.deleteMany({ courseId: id });
  }

  await Course.findByIdAndDelete(id);

  if (course.thumbnail?.storageKey) {
    await storageService.delete(course.thumbnail.storageKey, 'public').catch(() => undefined);
  }
}
