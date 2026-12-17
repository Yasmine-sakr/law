'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError, getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import { fetchPublicCourseBySlug } from '@/lib/public-api';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';
import { EmptyState, ErrorState, LoadingDetail } from '@/components/ui/StateBlocks';

interface CourseDetailViewProps {
  slug: string;
  locale: Locale;
  dict: Dictionary;
}

export function CourseDetailView({ slug, locale, dict }: CourseDetailViewProps) {
  const fetcher = useCallback(() => fetchPublicCourseBySlug(slug), [slug]);
  const { data, loading, error, refetch } = useAsyncQuery(fetcher);

  const isNotFound =
    error instanceof ApiClientError && (error.status === 404 || error.status === 400);
  const errorMessage =
    error && !isNotFound
      ? error instanceof Error
        ? error.message
        : dict.common.errorFallback
      : null;

  const course = data?.course ?? null;
  const curriculum = data?.curriculumPreview ?? [];

  const instructorName = course
    ? course.instructorId
      ? getLocalizedText(course.instructorId.name, locale)
      : getLocalizedText(course.instructorName, locale)
    : '';

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Link
        href={`/${locale}/courses`}
        className="inline-flex items-center text-sm font-medium text-amber-700 hover:text-amber-800"
      >
        <DirectionalArrow direction="back" /> {dict.courses.backToList}
      </Link>

      <div className="mt-6">
        {loading && <LoadingDetail />}
        {isNotFound && <EmptyState message={dict.common.notFoundDescription} />}
        {errorMessage && (
          <ErrorState
            title={dict.common.errorTitle}
            message={errorMessage}
            retryLabel={dict.common.retry}
            onRetry={refetch}
          />
        )}

        {!loading && course && (
          <div className="space-y-8">
            <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {getPublicMediaUrl(course.thumbnail?.storageKey) && (
                <img
                  src={getPublicMediaUrl(course.thumbnail?.storageKey)!}
                  alt={getLocalizedText(course.title, locale)}
                  className="h-64 w-full object-cover sm:h-80"
                />
              )}

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      course.pricingType === 'free'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {course.pricingType === 'free'
                      ? dict.courses.free
                      : course.price !== undefined
                        ? `${course.price} ${course.currency}`
                        : dict.courses.paid}
                  </span>

                  {getLocalizedText(course.duration, locale) && (
                    <span className="text-sm text-slate-500">
                      {dict.courses.duration}: {getLocalizedText(course.duration, locale)}
                    </span>
                  )}
                </div>

                <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {getLocalizedText(course.title, locale)}
                </h1>

                {instructorName && (
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    {dict.courses.instructor}: {instructorName}
                  </p>
                )}

                <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-700">
                  {getLocalizedText(course.description, locale)}
                </p>

                <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <p className="font-semibold">{dict.courses.enrollmentNoticeTitle}</p>
                  <p className="mt-1">
                    {course.pricingType === 'free'
                      ? dict.courses.enrollmentNoticeFree
                      : dict.courses.enrollmentNoticePaid
                          .replace('{price}', String(course.price ?? '—'))
                          .replace('{currency}', course.currency)}
                  </p>
                </div>
              </div>
            </article>

            {/* Curriculum Preview (no protected video or file URLs exposed) */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <h2 className="text-xl font-bold text-slate-900">{dict.courses.curriculumTitle}</h2>
              {curriculum.length > 0 ? (
                <ol className="mt-4 space-y-3">
                  {curriculum.map((lesson) => (
                    <li
                      key={lesson._id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                        {dict.courses.lessonOrder.replace('{order}', String(lesson.order))}
                      </span>
                      <h3 className="mt-1 text-base font-semibold text-slate-900">
                        {getLocalizedText(lesson.title, locale)}
                      </h3>
                      {getLocalizedText(lesson.description, locale) && (
                        <p className="mt-1 text-sm text-slate-600">
                          {getLocalizedText(lesson.description, locale)}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-sm text-slate-500">{dict.courses.curriculumEmpty}</p>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
