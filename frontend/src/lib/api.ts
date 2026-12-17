import type { ApiSuccessResponse } from '@/types/public';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:5000/api/v1';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiSuccessResponse<T>> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const message =
      payload?.error?.message || `Request failed with status ${response.status}`;
    const code = payload?.error?.code || 'API_ERROR';
    throw new ApiClientError(message, response.status, code);
  }

  return payload as ApiSuccessResponse<T>;
}

export function getPublicMediaUrl(storageKey?: string | null): string | null {
  if (!storageKey) return null;
  return `${API_BASE_URL}/media/public/${encodeURIComponent(storageKey)}`;
}
