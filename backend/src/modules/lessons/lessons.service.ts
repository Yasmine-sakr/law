import mongoose from 'mongoose';
import { Course } from '../../models/Course';
import { Enrollment } from '../../models/Enrollment';
import { Lesson, type ILesson, type ILessonAttachment } from '../../models/Lesson';
import type { IFileMeta } from '../../models/shared';
import { storageService, type StoredFileMeta } from '../../services/storage';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type {
  CreateLessonInput,
  UpdateLessonInput,
  UploadAttachmentBodyInput,
} from './lessons.validation';

async function assertCourseExists(courseId: string): Promise<void> {
  assertValidObjectId(courseId, 'course');
  const exists = await Course.exists({ _id: courseId });
  if (!exists) {
    throw new AppError('Parent course not found.', 404, 'NOT_FOUND');
  }
}

export async function listLessonsByCourse(courseId: string): Promise<ILesson[]> {
  await assertCourseExists(courseId);
  return Lesson.find({ courseId }).sort({ order: 1, createdAt: 1 });
}

export async function getAdminLessonById(lessonId: string): Promise<ILesson> {
  assertValidObjectId(lessonId, 'lesson');
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    throw new AppError('Lesson not found.', 404, 'NOT_FOUND');
  }
  return lesson;
}

export async function createLesson(
  courseId: string,
  input: CreateLessonInput,
): Promise<ILesson> {
  await assertCourseExists(courseId);

  return Lesson.create({
    courseId: new mongoose.Types.ObjectId(courseId),
    title: input.title,
    ...(input.description ? { description: input.description } : {}),
    order: input.order,
    isPublished: input.isPublished,
  });
}

export async function updateLesson(
  lessonId: string,
  input: UpdateLessonInput,
): Promise<ILesson> {
  const lesson = await getAdminLessonById(lessonId);

  if (input.title !== undefined) lesson.title = input.title;
  if (input.description !== undefined) lesson.description = input.description;
  if (input.order !== undefined) lesson.order = input.order;
  if (input.isPublished !== undefined) lesson.isPublished = input.isPublished;

  await lesson.save();
  return lesson;
}

export async function deleteLesson(lessonId: string): Promise<void> {
  assertValidObjectId(lessonId, 'lesson');

  const deleted = await Lesson.findByIdAndDelete(lessonId);
  if (!deleted) {
    throw new AppError('Lesson not found.', 404, 'NOT_FOUND');
  }

  if (deleted.sampleVideo?.storageKey) {
    await storageService.delete(deleted.sampleVideo.storageKey, 'lessons').catch(() => undefined);
  }
  for (const attachment of deleted.attachments ?? []) {
    await storageService.delete(attachment.storageKey, 'lessons').catch(() => undefined);
  }
}

export async function uploadLessonVideo(
  lessonId: string,
  file?: Express.Multer.File,
): Promise<ILesson> {
  if (!file) {
    throw new AppError('Video file is required.', 400, 'VALIDATION_ERROR');
  }

  const lesson = await getAdminLessonById(lessonId);
  const oldVideoKey = lesson.sampleVideo?.storageKey;

  const uploadedVideo: StoredFileMeta = await storageService.save(
    {
      buffer: file.buffer,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    },
    'lessons',
  );

  try {
    lesson.sampleVideo = uploadedVideo;
    await lesson.save();

    if (oldVideoKey) {
      await storageService.delete(oldVideoKey, 'lessons').catch(() => undefined);
    }

    return lesson;
  } catch (error) {
    await storageService.delete(uploadedVideo.storageKey, 'lessons').catch(() => undefined);
    throw error;
  }
}

export async function deleteLessonVideo(lessonId: string): Promise<ILesson> {
  const lesson = await getAdminLessonById(lessonId);
  const oldVideoKey = lesson.sampleVideo?.storageKey;

  if (!oldVideoKey) {
    throw new AppError('Lesson does not have a sample video.', 404, 'NOT_FOUND');
  }

  lesson.sampleVideo = undefined;
  await lesson.save();

  await storageService.delete(oldVideoKey, 'lessons').catch(() => undefined);
  return lesson;
}

export async function uploadLessonAttachment(
  lessonId: string,
  input: UploadAttachmentBodyInput,
  file?: Express.Multer.File,
): Promise<ILesson> {
  if (!file) {
    throw new AppError('Educational file is required.', 400, 'VALIDATION_ERROR');
  }

  const lesson = await getAdminLessonById(lessonId);

  const uploadedFile: StoredFileMeta = await storageService.save(
    {
      buffer: file.buffer,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    },
    'lessons',
  );

  try {
    lesson.attachments.push({
      _id: new mongoose.Types.ObjectId(),
      ...(input.title ? { title: input.title } : {}),
      ...uploadedFile,
    } as ILessonAttachment);

    await lesson.save();
    return lesson;
  } catch (error) {
    await storageService.delete(uploadedFile.storageKey, 'lessons').catch(() => undefined);
    throw error;
  }
}

export async function deleteLessonAttachment(
  lessonId: string,
  fileId: string,
): Promise<ILesson> {
  assertValidObjectId(fileId, 'file');
  const lesson = await getAdminLessonById(lessonId);

  const targetIndex = lesson.attachments.findIndex((att) => att._id.toString() === fileId);
  if (targetIndex === -1) {
    throw new AppError('Attachment not found.', 404, 'NOT_FOUND');
  }

  const target = lesson.attachments[targetIndex]!;
  lesson.attachments.splice(targetIndex, 1);
  await lesson.save();

  await storageService.delete(target.storageKey, 'lessons').catch(() => undefined);
  return lesson;
}

/**
 * Verifies that an approved, active student is actively enrolled in a published course
 * and that the requested lesson is also published.
 */
export async function getAuthorizedStudentLesson(
  studentId: string,
  lessonId: string,
): Promise<ILesson> {
  assertValidObjectId(lessonId, 'lesson');

  const lesson = await Lesson.findById(lessonId);
  if (!lesson || !lesson.isPublished) {
    throw new AppError('Lesson not found.', 404, 'NOT_FOUND');
  }

  const course = await Course.findById(lesson.courseId).select('isPublished');
  if (!course || !course.isPublished) {
    throw new AppError('Course is not available.', 404, 'NOT_FOUND');
  }

  const enrolled = await Enrollment.exists({
    studentId,
    courseId: lesson.courseId,
    status: 'active',
  });
  if (!enrolled) {
    throw new AppError(
      'You are not enrolled in this course.',
      403,
      'NOT_ENROLLED',
    );
  }

  return lesson;
}

export function getLessonVideoMeta(lesson: ILesson): IFileMeta {
  if (!lesson.sampleVideo) {
    throw new AppError('Sample video not found for this lesson.', 404, 'NOT_FOUND');
  }
  return lesson.sampleVideo;
}

export function getLessonAttachmentMeta(lesson: ILesson, fileId: string): ILessonAttachment {
  assertValidObjectId(fileId, 'file');
  const attachment = lesson.attachments.find((att) => att._id.toString() === fileId);
  if (!attachment) {
    throw new AppError('Attachment not found.', 404, 'NOT_FOUND');
  }
  return attachment;
}
