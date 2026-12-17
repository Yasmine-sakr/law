import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import {
  PUBLIC_IMAGE_CONTENT_TYPES,
  PUBLIC_IMAGE_FILENAME_REGEX,
} from '../../constants/upload';
import { storageService, type StorageService } from '../../services/storage';
import { AppError } from '../../utils/AppError';

/**
 * Factory for serving public image assets only (never lesson videos or documents).
 */
export function createPublicMediaHandler(storage: StorageService = storageService) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawFilename = req.params.filename;
      const filename = Array.isArray(rawFilename) ? rawFilename[0] : rawFilename;

      if (!filename || !PUBLIC_IMAGE_FILENAME_REGEX.test(filename)) {
        throw new AppError('Invalid public media filename.', 400, 'INVALID_FILENAME');
      }

      const size = await storage.getFileSize(filename, 'public');
      const ext = path.extname(filename).toLowerCase();
      const contentType = PUBLIC_IMAGE_CONTENT_TYPES[ext] ?? 'application/octet-stream';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', String(size));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');

      const stream = storage.getStream(filename, 'public');
      stream.on('error', (err) => next(err));
      stream.pipe(res);
    } catch (error) {
      next(error);
    }
  };
}

export const getPublicMedia = createPublicMediaHandler();
