import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import multer, { MulterError } from 'multer';
import { UPLOAD_RULES, type UploadCategory } from '../constants/upload';
import { AppError } from '../utils/AppError';

/**
 * Validates file extension and MIME type against the allowlist for the given category.
 * Exported separately so unit tests can verify validation logic directly.
 */
export function isAllowedUploadFile(
  category: UploadCategory,
  originalName: string,
  mimeType: string,
): { valid: boolean; reason?: string } {
  const rule = UPLOAD_RULES[category];
  const ext = path.extname(originalName).toLowerCase();

  if (!ext || !rule.allowedExtensions.includes(ext)) {
    return {
      valid: false,
      reason: `Unsupported file extension "${ext || 'none'}". Allowed: ${rule.allowedExtensions.join(', ')}.`,
    };
  }

  if (!rule.allowedMimeTypes.includes(mimeType.toLowerCase())) {
    return {
      valid: false,
      reason: `Unsupported MIME type "${mimeType}".`,
    };
  }

  return { valid: true };
}

/**
 * Express middleware for single-file multipart uploads with strict type and size enforcement.
 */
export function uploadSingleFile(category: UploadCategory, fieldName = 'file') {
  const rule = UPLOAD_RULES[category];

  const uploader = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: rule.maxBytes,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const check = isAllowedUploadFile(category, file.originalname, file.mimetype);
      if (!check.valid) {
        cb(new AppError(check.reason ?? 'Invalid upload file.', 400, 'INVALID_FILE_TYPE'));
        return;
      }
      cb(null, true);
    },
  }).single(fieldName);

  return (req: Request, res: Response, next: NextFunction): void => {
    uploader(req, res, (err: unknown) => {
      if (!err) {
        next();
        return;
      }

      if (err instanceof AppError) {
        next(err);
        return;
      }

      if (err instanceof MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          next(
            new AppError(
              `File exceeds the maximum allowed size of ${rule.maxSizeLabel}.`,
              400,
              'FILE_TOO_LARGE',
            ),
          );
          return;
        }
        next(new AppError(err.message, 400, 'UPLOAD_ERROR'));
        return;
      }

      next(new AppError('File upload failed.', 400, 'UPLOAD_ERROR'));
    });
  };
}
