'use client';

import Link from 'next/link';
import { useCallback, useEffect } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError, getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import { fetchStudentCourses, fetchStudentProfile } from '@/lib/student-api';
import { useAuth } from '@/components/auth/AuthProvider';
import { ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface StudentDashboardViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function StudentDashboardView({ locale, dict }: StudentDashboardViewProps) {
  const { refreshSession } = useAuth();

  const fetcher = useCallback(async () => {
    const [profile, courses] = await Promise.all([
      fetchStudentProfile(),
      fetchStudentCourses(),
    ]);
    return { profile, courses };
  }, []);

  const { data, loading, error, refetch } = useAsyncQuery(fetcher);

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

  const profile = data?.profile;
  const courses = data?.courses ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      {/* Header & Welcome */}
      <header className="rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {dict.student.welcome.replace('{name}', profile?.fullName ?? '')}
        </h1>
        <p className="mt-2 text-sm text-slate-300">{dict.student.dashboardSubtitle}</p>
      </header>

      {errorMessage && (
        <ErrorState
          title={dict.common.errorTitle}
          message={errorMessage}
          retryLabel={dict.common.retry}
          onRetry={refetch}
        />
      )}

      {/* Profile & Account Status Card */}
      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
      ) : (
        profile && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">{dict.student.profileTitle}</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-slate-500">{dict.student.usernameLabel}</dt>
                <dd className="mt-1 font-medium text-slate-900" dir="ltr">
                  <span className="inline-block text-start">{profile.username}</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{dict.student.emailLabel}</dt>
                <dd className="mt-1 font-medium text-slate-900" dir="ltr">
                  <span className="inline-block text-start">{profile.email}</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{dict.student.approvalLabel}</dt>
                <dd className="mt-1">
                  <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    {dict.student.approvedBadge}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{dict.student.activationLabel}</dt>
                <dd className="mt-1">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      profile.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {profile.isActive ? dict.student.activeBadge : dict.student.inactiveBadge}
                  </span>
                </dd>
              </div>
            </dl>
          </section>
        )
      )}

      {/* Enrolled Courses */}
      <section>
        <h2 className="mb-5 text-2xl font-bold text-slate-900">
          {dict.student.enrolledCoursesTitle}
        </h2>

        {loading ? (
          <LoadingGrid />
        ) : courses.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((item) => {
              const title = getLocalizedText(item.course.title, locale);
              const description = getLocalizedText(item.course.description, locale);
              const thumbUrl = getPublicMediaUrl(item.course.thumbnail?.storageKey);

              return (
                <article
                  key={item.enrollmentId}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-amber-300 hover:shadow-md"
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={title}
                      className="h-44 w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-44 w-full items-center justify-center bg-slate-900 px-4 text-center text-sm font-medium text-amber-400">
                      {title}
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.course.pricingType === 'free'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.course.pricingType === 'free'
                          ? dict.courses.free
                          : item.course.price !== undefined
                            ? `${item.course.price} ${item.course.currency}`
                            : dict.courses.paid}
                      </span>

                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {dict.student.enrollmentActive}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-semibold text-slate-900">{title}</h3>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
                      {description}
                    </p>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <Link
                        href={`/${locale}/student/courses/${item.course._id}`}
                        className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        {dict.student.openCourse}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          !errorMessage && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm text-slate-600">{dict.student.enrolledCoursesEmpty}</p>
              <Link
                href={`/${locale}/courses`}
                className="mt-4 inline-flex rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700"
              >
                {dict.student.browseCoursesCta}
              </Link>
            </div>
          )
        )}
      </section>
    </div>
  );
}
