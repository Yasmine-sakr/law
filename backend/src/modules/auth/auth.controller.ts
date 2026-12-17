import { Request, Response } from 'express';
import { env } from '../../config/env';
import * as authService from './auth.service';
import type { LoginInput, RegisterInput } from './auth.validation';

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  const user = await authService.registerStudent(req.body as RegisterInput);
  res.status(201).json({
    success: true,
    message: 'Registration submitted. Your account is pending administrator approval.',
    data: { user },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { user, token } = await authService.loginUser(req.body as LoginInput);

  res.cookie(env.COOKIE_NAME, token, getCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: { user },
  });
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
    data: null,
  });
}

export function me(req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    message: 'Current user fetched.',
    data: { user: req.user },
  });
}
