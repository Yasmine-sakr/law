import { apiFetch } from './api';
import type { AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await apiFetch<{ user: AuthUser }>('/auth/me');
  return res.data.user;
}

export async function loginWithCredentials(payload: LoginPayload): Promise<AuthUser> {
  const res = await apiFetch<{ user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data.user;
}

export async function registerStudentAccount(payload: RegisterPayload): Promise<AuthUser> {
  const res = await apiFetch<{ user: AuthUser }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data.user;
}

export async function logoutSession(): Promise<void> {
  await apiFetch<null>('/auth/logout', {
    method: 'POST',
  });
}
