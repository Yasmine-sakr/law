import type { NextFunction, Request, Response } from 'express';
import { storageService } from '../../services/storage';
import { AppError } from '../../utils/AppError';
import * as lessonsService from './lessons.service';
import type {
  CreateLessonInput,
  UpdateLessonInput,
  UploadAttachmentBodyInput,
} from './lessons.validation';

async function streamLessonVideo(
  req: Request,
  res: Response,
  next: NextFunction,
  storageKey: string,
  mimeType: string,
): Promise<void> {
  const fileSize = await storageService.getFileSize(storageKey, 'lessons');
  const rangeHeader = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');

  if (rangeHeader) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
    if (!match) {
      throw new AppError('Invalid Range header.', 416, 'RANGE_NOT_SATISFIABLE');
    }

    const start = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      throw new AppError('Requested range not satisfiable.', 416, 'RANGE_NOT_SATISFIABLE');
    }

    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', String(chunkSize));
    res.setHeader('Content-Type', mimeType);

    const stream = storageService.getStream(storageKey, 'lessons', { start, end });
    stream.on('error', (err) => next(err));
    stream.pipe(res);
    return;
  }

  res.status(200);
  res.setHeader('Content-Length', String(fileSize));
  res.setHeader('Content-Type', mimeType);

  const stream = storageService.getStream(storageKey, 'lessons');
  stream.on('error', (err) => next(err));
  stream.pipe(res);
}

async function streamLessonAttachment(
  res: Response,
  next: NextFunction,
  storageKey: string,
  mimeType: string,
  originalName: string,
): Promise<void> {
  const fileSize = await storageService.getFileSize(storageKey, 'lessons');
  const safeName = originalName.replace(/["\r\n]/g, '_');

  res.status(200);
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', String(fileSize));
  res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');

  const stream = storageService.getStream(storageKey, 'lessons');
  stream.on('error', (err) => next(err));
  stream.pipe(res);
}

export async function listCourseLessons(req: Request, res: Response): Promise<void> {
  const lessons = await lessonsService.listLessonsByCourse(String(req.params.courseId));
  res.status(200).json({
    success: true,
    message: 'Lessons fetched successfully.',
    data: { lessons },
  });
}

export async function getLesson(req: Request, res: Response): Promise<void> {
  const lesson = await lessonsService.getAdminLessonById(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Lesson fetched successfully.',
    data: { lesson },
  });
}

export async function createLesson(req: Request, res: Response): Promise<void> {
  const lesson = await lessonsService.createLesson(
    String(req.params.courseId),
    req.body as CreateLessonInput,
  );
  res.status(201).json({
    success: true,
    message: 'Lesson created successfully.',
    data: { lesson },
  });
}

export async function updateLesson(req: Request, res: Response): Promise<void> {
  const lesson = await lessonsService.updateLesson(
    String(req.params.id),
    req.body as UpdateLessonInput,
  );
  res.status(200).json({
    success: true,
    message: 'Lesson updated successfully.',
    data: { lesson },
  });
}

export async function deleteLesson(req: Request, res: Response): Promise<void> {
  await lessonsService.deleteLesson(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Lesson deleted successfully.',
    data: null,
  });
}

export async function uploadVideo(req: Request, res: Response): Promise<void> {
  const lesson = await lessonsService.uploadLessonVideo(String(req.params.id), req.file);
  res.status(200).json({
    success: true,
    message: 'Sample video uploaded successfully.',
    data: { lesson },
  });
}

export async function deleteVideo(req: Request, res: Response): Promise<void> {
  const lesson = await lessonsService.deleteLessonVideo(String(req.params.id));
  res.status(200).json({
    success: true,
    message: 'Sample video deleted successfully.',
    data: { lesson },
  });
}

export async function previewAdminVideo(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const lesson = await lessonsService.getAdminLessonById(String(req.params.id));
  const video = lessonsService.getLessonVideoMeta(lesson);
  await streamLessonVideo(req, res, next, video.storageKey, video.mimeType);
}

export async function uploadAttachment(req: Request, res: Response): Promise<void> {
  const lesson = await lessonsService.uploadLessonAttachment(
    String(req.params.id),
    req.body as UploadAttachmentBodyInput,
    req.file,
  );
  res.status(200).json({
    success: true,
    message: 'Educational file uploaded successfully.',
    data: { lesson },
  });
}

export async function previewAdminAttachment(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const lesson = await lessonsService.getAdminLessonById(String(req.params.id));
  const attachment = lessonsService.getLessonAttachmentMeta(lesson, String(req.params.fileId));
  await streamLessonAttachment(
    res,
    next,
    attachment.storageKey,
    attachment.mimeType,
    attachment.originalName,
  );
}

export async function deleteAttachment(req: Request, res: Response): Promise<void> {
  const lesson = await lessonsService.deleteLessonAttachment(
    String(req.params.id),
    String(req.params.fileId),
  );
  res.status(200).json({
    success: true,
    message: 'Educational file deleted successfully.',
    data: { lesson },
  });
}

export async function streamStudentVideo(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const lesson = await lessonsService.getAuthorizedStudentLesson(
    req.user!.id,
    String(req.params.lessonId),
  );
  const video = lessonsService.getLessonVideoMeta(lesson);
  await streamLessonVideo(req, res, next, video.storageKey, video.mimeType);
}

export async function downloadStudentAttachment(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const lesson = await lessonsService.getAuthorizedStudentLesson(
    req.user!.id,
    String(req.params.lessonId),
  );
  const attachment = lessonsService.getLessonAttachmentMeta(
    lesson,
    String(req.params.fileId),
  );
  await streamLessonAttachment(
    res,
    next,
    attachment.storageKey,
    attachment.mimeType,
    attachment.originalName,
  );
}
