'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { ApiClientError } from '@/lib/api';
import { useAuth } from './AuthProvider';

interface LoginViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function LoginView({ locale, dict }: LoginViewProps) {
  const router = useRouter();
  const { user, status, login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // If already authenticated, redirect to role portal
  useEffect(() => {
    if (status === 'authenticated' && user) {
      if (user.role === 'admin') {
        router.replace(`/${locale}/admin`);
      } else if (user.role === 'student' && user.approvalStatus === 'approved' && user.isActive) {
        router.replace(`/${locale}/student`);
      }
    }
  }, [status, user, router, locale]);

  const mapAuthErrorMessage = (err: ApiClientError): string => {
    const errorsMap = dict.auth.errors as Record<string, string>;
    return errorsMap[err.code] ?? err.message ?? dict.common.errorFallback;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errors: { identifier?: string; password?: string } = {};
    if (identifier.trim().length === 0) {
      errors.identifier = dict.auth.validation.identifier;
    }
    if (password.length === 0) {
      errors.password = dict.auth.validation.passwordRequired;
    }
    setFieldErrors(errors);
    setServerError(null);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login({
        identifier: identifier.trim(),
        password,
      });

      if (loggedInUser.role === 'admin') {
        router.push(`/${locale}/admin`);
      } else {
        router.push(`/${locale}/student`);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(mapAuthErrorMessage(err));
      } else {
        setServerError(dict.common.errorFallback);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{dict.auth.loginTitle}</h1>
        <p className="mt-2 text-sm text-slate-600">{dict.auth.loginSubtitle}</p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {serverError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700">
              {dict.auth.identifier}
            </label>
            <input
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={dict.auth.identifierPlaceholder}
              dir="ltr"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
            />
            {fieldErrors.identifier && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.identifier}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              {dict.auth.password}
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={dict.auth.passwordPlaceholder}
              dir="ltr"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? dict.auth.loggingIn : dict.auth.loginSubmit}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          {dict.auth.noAccount}{' '}
          <Link
            href={`/${locale}/register`}
            className="font-semibold text-amber-700 hover:text-amber-800"
          >
            {dict.auth.createAccountLink}
          </Link>
        </p>
      </div>
    </div>
  );
}
