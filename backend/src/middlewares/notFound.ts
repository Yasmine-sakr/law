import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';

/**
 * Handles requests to undefined API routes.
 */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}
