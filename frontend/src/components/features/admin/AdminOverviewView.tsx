'use client';

import Link from 'next/link';
import { useCallback, useEffect } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError } from '@/lib/api';
import { fetchAdminDashboardSummary } from '@/lib/admin-api';
import { useAuth } from '@/components/auth/AuthProvider';
import { ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminOverviewViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function AdminOverviewView({ locale, dict }: AdminOverviewViewProps) {
  const { refreshSession } = useAuth();

  const fetcher = useCallback(() => fetchAdminDashboardSummary(), []);
  const { data: summary, loading, error, refetch } = useAsyncQuery(fetcher);

  useEffect(() => {
    if (error instanceof ApiClientError && error.status === 401) {
      void refreshSession();
    }
  }, [error, refreshSession]);

  const errorMessage =
    error && !(error instanceof ApiClientError && error.status === 401)
      ? error instanceof Error
        ? error.message
        : dict.common.errorFallback
      : null;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-slate-900 p-6 text-white">
        <h1 className="text-2xl font-bold">{dict.admin.title}</h1>
        <p className="mt-1 text-sm text-slate-300">{dict.admin.overview.subtitle}</p>
      </header>

      {errorMessage && (
        <ErrorState
          title={dict.common.errorTitle}
          message={errorMessage}
          retryLabel={dict.common.retry}
          onRetry={refetch}
        />
      )}

      {loading ? (
        <LoadingGrid count={6} />
      ) : (
        summary && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Link
                href={`/${locale}/admin/students`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-amber-300"
              >
                <p className="text-xs font-medium text-slate-500">
                  {dict.admin.overview.studentsTotal}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {summary.students.total}
                </p>
                <p className="mt-2 text-xs text-amber-700">
                  {dict.admin.overview.studentsPending}: {summary.students.pending} ·{' '}
                  {dict.admin.overview.studentsApproved}: {summary.students.approved}
                </p>
              </Link>

              <Link
                href={`/${locale}/admin/enrollments`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-amber-300"
              >
                <p className="text-xs font-medium text-slate-500">
                  {dict.admin.overview.enrollmentsActive}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {summary.enrollments.active}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {dict.admin.enrollments.revoked}: {summary.enrollments.revoked}
                </p>
              </Link>

              <Link
                href={`/${locale}/admin/consultations`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-amber-300"
              >
                <p className="text-xs font-medium text-slate-500">
                  {dict.admin.overview.consultationsTotal}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {summary.consultations.total}
                </p>
                <p className="mt-2 text-xs text-amber-700">
                  {dict.admin.overview.consultationsPending}: {summary.consultations.pending}
                </p>
              </Link>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">
                  {dict.admin.overview.coursesTotal}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {summary.courses.total}
                </p>
                <p className="mt-2 text-xs text-emerald-700">
                  {dict.admin.overview.coursesPublished}: {summary.courses.published}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">
                  {dict.admin.overview.servicesTotal}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {summary.services.total}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {dict.admin.overview.coursesPublished}: {summary.services.published}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">
                  {dict.admin.overview.lawyersTotal}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {summary.lawyers.total}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {dict.admin.overview.coursesPublished}: {summary.lawyers.published}
                </p>
              </div>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">
                {dict.admin.overview.consultationsBreakdown}
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                {(['pending', 'reviewed', 'contacted', 'closed'] as const).map((statusKey) => (
                  <div
                    key={statusKey}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                  >
                    <p className="text-xs text-slate-500">
                      {dict.admin.consultations.statuses[statusKey]}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {summary.consultations[statusKey]}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
