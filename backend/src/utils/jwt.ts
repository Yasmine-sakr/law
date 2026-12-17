import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './AppError';
import type { UserRole } from '../models/User';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

function getJwtSecret(): string {
  if (!env.JWT_SECRET) {
    throw new AppError(
      'JWT_SECRET is not configured in environment variables.',
      500,
      'AUTH_CONFIG_ERROR',
    );
  }
  return env.JWT_SECRET;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, getJwtSecret(), options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
    if (!decoded.sub || (decoded.role !== 'student' && decoded.role !== 'admin')) {
      throw new AppError('Invalid authentication token.', 401, 'UNAUTHORIZED');
    }
    return {
      sub: decoded.sub,
      role: decoded.role,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Authentication token is invalid or expired.', 401, 'UNAUTHORIZED');
  }
}
