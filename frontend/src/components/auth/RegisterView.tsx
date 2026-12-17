'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { ApiClientError } from '@/lib/api';
import { registerStudentAccount } from '@/lib/auth-api';
import type { AuthUser, RegisterPayload } from '@/types/auth';

interface RegisterViewProps {
  locale: Locale;
  dict: Dictionary;
}

type FieldErrors = Partial<Record<keyof RegisterPayload, string>>;

const USERNAME_REGEX = /^[a-z0-9_.-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterView({ locale, dict }: RegisterViewProps) {
  const [form, setForm] = useState<RegisterPayload>({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [registeredUser, setRegisteredUser] = useState<AuthUser | null>(null);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    const fullName = form.fullName.trim();
    const username = form.username.trim().toLowerCase();
    const email = form.email.trim().toLowerCase();

    if (fullName.length < 2 || fullName.length > 100) {
      errors.fullName = dict.auth.validation.fullName;
    }
    if (username.length < 3 || username.length > 30 || !USERNAME_REGEX.test(username)) {
      errors.username = dict.auth.validation.username;
    }
    if (!EMAIL_REGEX.test(email)) {
      errors.email = dict.auth.validation.email;
    }
    if (form.password.length < 8 || form.password.length > 128) {
      errors.password = dict.auth.validation.passwordLength;
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = dict.auth.validation.confirmPassword;
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errors = validate();
    setFieldErrors(errors);
    setServerError(null);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await registerStudentAccount({
        fullName: form.fullName.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setRegisteredUser(user);
    } catch (err) {
      if (err instanceof ApiClientError) {
        const errorsMap = dict.auth.errors as Record<string, string>;
        setServerError(errorsMap[err.code] ?? err.message ?? dict.common.errorFallback);
      } else {
        setServerError(dict.common.errorFallback);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{dict.auth.registerTitle}</h1>
        <p className="mt-2 text-sm text-slate-600">{dict.auth.registerSubtitle}</p>

        {registeredUser ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-lg font-bold text-amber-900">{dict.auth.registerSuccessTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-amber-800">
              {dict.auth.registerSuccessMessage}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={`/${locale}/login`}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {dict.auth.loginLink}
              </Link>
              <Link
                href={`/${locale}`}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {dict.common.backToHome}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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
                {dict.auth.fullName}
              </label>
              <input
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder={dict.auth.fullNamePlaceholder}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.auth.username}
              </label>
              <input
                type="text"
                autoComplete="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder={dict.auth.usernamePlaceholder}
                dir="ltr"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.username && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.username}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.auth.email}
              </label>
              <input
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={dict.auth.emailPlaceholder}
                dir="ltr"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {dict.auth.password}
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={dict.auth.passwordPlaceholder}
                  dir="ltr"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                />
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {dict.auth.confirmPassword}
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder={dict.auth.passwordPlaceholder}
                  dir="ltr"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-start text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? dict.auth.registering : dict.auth.registerSubmit}
            </button>
          </form>
        )}

        {!registeredUser && (
          <p className="mt-6 text-center text-sm text-slate-600">
            {dict.auth.hasAccount}{' '}
            <Link
              href={`/${locale}/login`}
              className="font-semibold text-amber-700 hover:text-amber-800"
            >
              {dict.auth.loginLink}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
