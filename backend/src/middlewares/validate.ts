import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { AppError } from '../utils/AppError';

/**
 * Validates req.body against a Zod schema and replaces req.body with the parsed result
 * (stripping unknown fields when strict/strip is used).
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(
        new AppError(
          'Validation failed.',
          400,
          'VALIDATION_ERROR',
          result.error.flatten().fieldErrors,
        ),
      );
    }
    req.body = result.data;
    next();
  };
}
