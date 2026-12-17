'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import type { UserRole } from '@/types/auth';
import { useAuth } from './AuthProvider';

interface AuthGuardProps {
  locale: Locale;
  dict: Dictionary;
  requiredRole?: UserRole;
  children: ReactNode;
}

export function AuthGuard({
  locale,
  dict,
  requiredRole,
  children,
}: AuthGuardProps) {
  const router = useRouter();
  const { user, status } = useAuth();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace(`/${locale}/login`);
    }
  }, [status, router, locale]);

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-amber-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            {dict.auth.guard.checkingSession}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const isInactive = !user.isActive;
  const isPendingStudent = user.role === 'student' && user.approvalStatus === 'pending';
  const isRejectedStudent = user.role === 'student' && user.approvalStatus === 'rejected';
  const isWrongRole = requiredRole !== undefined && user.role !== requiredRole;

  if (isInactive || isPendingStudent || isRejectedStudent || isWrongRole) {
    let reason = dict.auth.guard.forbiddenDescription;
    if (isInactive) reason = dict.auth.guard.inactiveDescription;
    else if (isPendingStudent) reason = dict.auth.guard.pendingDescription;
    else if (isRejectedStudent) reason = dict.auth.guard.rejectedDescription;

    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
          <h1 className="text-2xl font-bold text-red-900">{dict.auth.guard.forbiddenTitle}</h1>
          <p className="mt-2 text-sm text-slate-600">{reason}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/${locale}`}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {dict.auth.guard.backToHome}
            </Link>
            {user.role === 'student' && user.approvalStatus === 'approved' && user.isActive && (
              <Link
                href={`/${locale}/student`}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
              >
                {dict.auth.guard.goToStudent}
              </Link>
            )}
            {user.role === 'admin' && user.isActive && (
              <Link
                href={`/${locale}/admin`}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                {dict.auth.guard.goToAdmin}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
