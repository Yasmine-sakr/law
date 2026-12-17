'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import {
  fetchStudentCourseDetails,
  fetchStudentLessonDetails,
  getStudentLessonFileUrl,
  getStudentLessonVideoUrl,
} from '@/lib/student-api';
import { useAuth } from '@/components/auth/AuthProvider';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';
import { EmptyState, ErrorState, LoadingDetail } from '@/components/ui/StateBlocks';

interface StudentCourseViewProps {
  courseId: string;
  locale: Locale;
  dict: Dictionary;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function StudentCourseView({ courseId, locale, dict }: StudentCourseViewProps) {
  const { refreshSession } = useAuth();
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const courseFetcher = useCallback(
    () => fetchStudentCourseDetails(courseId),
    [courseId],
  );
  const {
    data: courseData,
    loading: courseLoading,
    error: courseError,
    refetch: refetchCourse,
  } = useAsyncQuery(courseFetcher);

  useEffect(() => {
    if (courseError instanceof ApiClientError && courseError.status === 401) {
      void refreshSession();
    }
  }, [courseError, refreshSession]);

  const lessons = courseData?.lessons ?? [];
  const activeLessonId = selectedLessonId ?? lessons[0]?._id ?? null;

  const lessonFetcher = useCallback(async () => {
    if (!activeLessonId) return null;
    return fetchStudentLessonDetails(activeLessonId);
  }, [activeLessonId]);

  const {
    data: lessonDetail,
    loading: lessonLoading,
    error: lessonError,
    refetch: refetchLesson,
  } = useAsyncQuery(lessonFetcher);

  useEffect(() => {
    if (lessonError instanceof ApiClientError && lessonError.status === 401) {
      void refreshSession();
    }
  }, [lessonError, refreshSession]);

  const isForbidden =
    courseError instanceof ApiClientError && courseError.status === 403;
  const isNotFound =
    courseError instanceof ApiClientError &&
    (courseError.status === 404 || courseError.status === 400);
  const isUnauth =
    courseError instanceof ApiClientError && courseError.status === 401;

  const courseErrorMessage =
    courseError && !isForbidden && !isNotFound && !isUnauth
      ? courseError instanceof Error
        ? courseError.message
        : dict.common.errorFallback
      : null;

  const lessonErrorMessage =
    lessonError && !(lessonError instanceof ApiClientError && lessonError.status === 401)
      ? lessonError instanceof Error
        ? lessonError.message
        : dict.common.errorFallback
      : null;

  const activeIndex = lessons.findIndex((l) => l._id === activeLessonId);
  const prevLesson = activeIndex > 0 ? lessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : null;

  const instructorName = courseData?.course
    ? courseData.course.instructorId
      ? getLocalizedText(courseData.course.instructorId.name, locale)
      : getLocalizedText(courseData.course.instructorName, locale)
    : '';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href={`/${locale}/student`}
        className="inline-flex items-center text-sm font-medium text-amber-700 hover:text-amber-800"
      >
        <DirectionalArrow direction="back" /> {dict.student.backToDashboard}
      </Link>

      <div className="mt-6">
        {courseLoading && <LoadingDetail />}

        {isForbidden && (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <h1 className="text-xl font-bold text-red-900">
              {dict.student.notEnrolledTitle}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {dict.student.notEnrolledDescription}
            </p>
          </div>
        )}

        {isNotFound && <EmptyState message={dict.student.courseNotFoundDescription} />}

        {courseErrorMessage && (
          <ErrorState
            title={dict.common.errorTitle}
            message={courseErrorMessage}
            retryLabel={dict.common.retry}
            onRetry={refetchCourse}
          />
        )}

        {!courseLoading && courseData && (
          <div className="space-y-8">
            {/* Course Summary Header */}
            <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {dict.student.enrollmentActive}
                </span>
                {getLocalizedText(courseData.course.duration, locale) && (
                  <span className="text-sm text-slate-500">
                    {dict.courses.duration}: {getLocalizedText(courseData.course.duration, locale)}
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
                {getLocalizedText(courseData.course.title, locale)}
              </h1>

              {instructorName && (
                <p className="mt-2 text-sm font-medium text-slate-600">
                  {dict.courses.instructor}: {instructorName}
                </p>
              )}

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {getLocalizedText(courseData.course.description, locale)}
              </p>
            </header>

            {lessons.length === 0 ? (
              <EmptyState message={dict.student.lessonsEmpty} />
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Lessons Sidebar */}
                <aside className="lg:col-span-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <h2 className="mb-3 px-2 text-base font-bold text-slate-900">
                      {dict.student.lessonsTitle}
                    </h2>
                    <ul className="space-y-2">
                      {lessons.map((lesson) => {
                        const isSelected = lesson._id === activeLessonId;
                        return (
                          <li key={lesson._id}>
                            <button
                              type="button"
                              onClick={() => setSelectedLessonId(lesson._id)}
                              className={`w-full rounded-xl border p-3 text-start transition ${
                                isSelected
                                  ? 'border-amber-500 bg-amber-50'
                                  : 'border-slate-200 bg-white hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-amber-700">
                                  {dict.courses.lessonOrder.replace(
                                    '{order}',
                                    String(lesson.order),
                                  )}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {lesson.hasVideo && (
                                    <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                      {dict.student.hasVideoBadge}
                                    </span>
                                  )}
                                  {lesson.attachmentsCount > 0 && (
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                                      {dict.student.attachmentsCountBadge.replace(
                                        '{count}',
                                        String(lesson.attachmentsCount),
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="mt-1 text-sm font-semibold text-slate-900">
                                {getLocalizedText(lesson.title, locale)}
                              </p>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </aside>

                {/* Lesson Viewer */}
                <section className="lg:col-span-8">
                  {lessonLoading ? (
                    <LoadingDetail />
                  ) : lessonErrorMessage ? (
                    <ErrorState
                      title={dict.common.errorTitle}
                      message={lessonErrorMessage}
                      retryLabel={dict.common.retry}
                      onRetry={refetchLesson}
                    />
                  ) : lessonDetail ? (
                    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                          {dict.courses.lessonOrder.replace(
                            '{order}',
                            String(lessonDetail.order),
                          )}
                        </span>
                        <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                          {getLocalizedText(lessonDetail.title, locale)}
                        </h2>
                        {getLocalizedText(lessonDetail.description, locale) && (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                            {getLocalizedText(lessonDetail.description, locale)}
                          </p>
                        )}
                      </div>

                      {/* Protected Video Player */}
                      <div>
                        <h3 className="mb-2 text-sm font-semibold text-slate-900">
                          {dict.student.lessonVideoTitle}
                        </h3>
                        {lessonDetail.hasVideo ? (
                          <div className="overflow-hidden rounded-xl bg-slate-950">
                            <video
                              key={lessonDetail._id}
                              controls
                              crossOrigin="use-credentials"
                              preload="metadata"
                              className="aspect-video w-full"
                              src={getStudentLessonVideoUrl(lessonDetail._id)}
                            />
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                            {dict.student.noVideoAvailable}
                          </div>
                        )}
                      </div>

                      {/* Protected Educational Attachments */}
                      <div>
                        <h3 className="mb-3 text-sm font-semibold text-slate-900">
                          {dict.student.attachmentsTitle}
                        </h3>
                        {lessonDetail.attachments.length > 0 ? (
                          <ul className="space-y-2.5">
                            {lessonDetail.attachments.map((att) => (
                              <li
                                key={att._id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-slate-900">
                                    {getLocalizedText(att.title, locale, att.originalName)}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {att.originalName} · {formatFileSize(att.size)}
                                  </p>
                                </div>
                                <a
                                  href={getStudentLessonFileUrl(lessonDetail._id, att._id)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="shrink-0 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
                                >
                                  {dict.student.downloadFile}
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-slate-500">
                            {dict.student.noAttachments}
                          </p>
                        )}
                      </div>

                      {/* Previous / Next Lesson Controls */}
                      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          disabled={!prevLesson}
                          onClick={() => prevLesson && setSelectedLessonId(prevLesson._id)}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <DirectionalArrow direction="back" /> {dict.student.previousLesson}
                        </button>
                        <button
                          type="button"
                          disabled={!nextLesson}
                          onClick={() => nextLesson && setSelectedLessonId(nextLesson._id)}
                          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {dict.student.nextLesson} <DirectionalArrow />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <EmptyState message={dict.student.selectLessonPrompt} />
                  )}
                </section>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
