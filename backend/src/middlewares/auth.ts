import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { User, type ApprovalStatus, type UserRole } from '../models/User';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  isActive: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Verifies the HttpOnly JWT cookie and loads the current user from MongoDB
 * to enforce live approvalStatus and isActive checks.
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[env.COOKIE_NAME] as string | undefined;
  if (!token) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);

  if (!user) {
    return next(new AppError('Account no longer exists.', 401, 'UNAUTHORIZED'));
  }

  if (!user.isActive) {
    return next(new AppError('Your account is inactive. Contact an administrator.', 403, 'ACCOUNT_INACTIVE'));
  }

  if (user.role === 'student' && user.approvalStatus !== 'approved') {
    const code = user.approvalStatus === 'pending' ? 'ACCOUNT_PENDING' : 'ACCOUNT_REJECTED';
    const message =
      user.approvalStatus === 'pending'
        ? 'Your student account is pending administrator approval.'
        : 'Your student registration was rejected.';
    return next(new AppError(message, 403, code));
  }

  req.user = {
    id: user._id.toString(),
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    role: user.role,
    approvalStatus: user.approvalStatus,
    isActive: user.isActive,
  };

  next();
}

/**
 * Enforces role-based access control using the server-verified user record.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
    }

    next();
  };
}

export const requireActiveStudent = requireRole('student');
export const requireAdmin = requireRole('admin');
