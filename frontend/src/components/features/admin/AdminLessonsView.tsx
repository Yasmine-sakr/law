'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import {
  createAdminLesson,
  deleteAdminLesson,
  deleteAdminLessonFile,
  deleteAdminLessonVideo,
  fetchAdminCourseLessons,
  fetchAdminCoursesOptions,
  getAdminLessonFilePreviewUrl,
  getAdminLessonVideoPreviewUrl,
  updateAdminLesson,
  uploadAdminLessonFile,
  uploadAdminLessonVideo,
} from '@/lib/admin-api';
import type { AdminLesson } from '@/types/admin';
import { useAuth } from '@/components/auth/AuthProvider';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminLessonsViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function AdminLessonsView({ locale, dict }: AdminLessonsViewProps) {
  const { refreshSession } = useAuth();
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get('courseId') ?? '';

  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId);
  const [editing, setEditing] = useState<AdminLesson | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [order, setOrder] = useState('1');
  const [isPublished, setIsPublished] = useState(true);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadingMediaLessonId, setUploadingMediaLessonId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const coursesFetcher = useCallback(() => fetchAdminCoursesOptions(), []);
  const {
    data: courses,
    loading: coursesLoading,
    error: coursesError,
    refetch: refetchCourses,
  } = useAsyncQuery(coursesFetcher);

  const effectiveCourseId = selectedCourseId || courses?.[0]?._id || '';

  const lessonsFetcher = useCallback(async () => {
    if (!effectiveCourseId) return [];
    return fetchAdminCourseLessons(effectiveCourseId);
  }, [effectiveCourseId]);

  const {
    data: lessons,
    loading: lessonsLoading,
    error: lessonsError,
    refetch: refetchLessons,
  } = useAsyncQuery(lessonsFetcher);

  useEffect(() => {
    if (
      (coursesError instanceof ApiClientError && coursesError.status === 401) ||
      (lessonsError instanceof ApiClientError && lessonsError.status === 401)
    ) {
      void refreshSession();
    }
  }, [coursesError, lessonsError, refreshSession]);

  const errorObj = coursesError || lessonsError;
  const errorMessage =
    errorObj && !(errorObj instanceof ApiClientError && errorObj.status === 401)
      ? errorObj instanceof Error
        ? errorObj.message
        : dict.common.errorFallback
      : null;

  const openCreate = () => {
    setEditing(null);
    setTitleAr('');
    setTitleEn('');
    setDescAr('');
    setDescEn('');
    setOrder(String((lessons?.length ?? 0) + 1));
    setIsPublished(true);
    setFeedback(null);
    setShowForm(true);
  };

  const openEdit = (lesson: AdminLesson) => {
    setEditing(lesson);
    setTitleAr(lesson.title.ar ?? '');
    setTitleEn(lesson.title.en ?? '');
    setDescAr(lesson.description?.ar ?? '');
    setDescEn(lesson.description?.en ?? '');
    setOrder(String(lesson.order));
    setIsPublished(lesson.isPublished);
    setFeedback(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveCourseId || saving) return;

    if (!titleAr.trim() && !titleEn.trim()) {
      setFeedback({ type: 'error', text: dict.admin.content.bilingualRequired });
      return;
    }

    const payload = {
      title: { ar: titleAr.trim(), en: titleEn.trim() },
      ...(descAr.trim() || descEn.trim()
        ? { description: { ar: descAr.trim(), en: descEn.trim() } }
        : {}),
      order: Math.max(1, Number(order) || 1),
      isPublished,
    };

    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await updateAdminLesson(editing._id, payload);
      } else {
        await createAdminLesson(effectiveCourseId, payload);
      }
      setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.lessonSaved });
      refetchLessons();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (lesson: AdminLesson) => {
    if (busyId) return;
    setBusyId(lesson._id);
    setFeedback(null);
    try {
      await updateAdminLesson(lesson._id, { isPublished: !lesson.isPublished });
      refetchLessons();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteLesson = async (id: string) => {
    if (busyId || !window.confirm(dict.admin.content.confirmDelete)) return;
    setBusyId(id);
    setFeedback(null);
    try {
      await deleteAdminLesson(id);
      if (editing?._id === id) setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.lessonDeleted });
      refetchLessons();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleVideoUpload = async (lessonId: string, file: File | null) => {
    if (!file || uploadingMediaLessonId) return;
    const formData = new FormData();
    formData.append('video', file);
    setUploadingMediaLessonId(lessonId);
    setFeedback(null);
    try {
      await uploadAdminLessonVideo(lessonId, formData);
      refetchLessons();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setUploadingMediaLessonId(null);
    }
  };

  const handleVideoDelete = async (lessonId: string) => {
    if (uploadingMediaLessonId || !window.confirm(dict.admin.content.confirmDelete)) return;
    setUploadingMediaLessonId(lessonId);
    setFeedback(null);
    try {
      await deleteAdminLessonVideo(lessonId);
      refetchLessons();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setUploadingMediaLessonId(null);
    }
  };

  const handleFileUpload = async (lessonId: string, file: File | null) => {
    if (!file || uploadingMediaLessonId) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploadingMediaLessonId(lessonId);
    setFeedback(null);
    try {
      await uploadAdminLessonFile(lessonId, formData);
      refetchLessons();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setUploadingMediaLessonId(null);
    }
  };

  const handleFileDelete = async (lessonId: string, fileId: string) => {
    if (uploadingMediaLessonId || !window.confirm(dict.admin.content.confirmDelete)) return;
    setUploadingMediaLessonId(lessonId);
    setFeedback(null);
    try {
      await deleteAdminLessonFile(lessonId, fileId);
      refetchLessons();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setUploadingMediaLessonId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{dict.admin.content.lessonsTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{dict.admin.content.lessonsSubtitle}</p>
        </div>
        <button
          type="button"
          disabled={!effectiveCourseId}
          onClick={openCreate}
          className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
        >
          + {dict.admin.content.create}
        </button>
      </header>

      {feedback && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Course Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
          {dict.admin.content.selectCourseFilter}
        </label>
        <select
          value={effectiveCourseId}
          onChange={(e) => {
            setSelectedCourseId(e.target.value);
            setShowForm(false);
          }}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:max-w-md"
        >
          {(courses ?? []).length === 0 ? (
            <option value="">{dict.admin.students.noCoursesAvailable}</option>
          ) : (
            (courses ?? []).map((c) => (
              <option key={c._id} value={c._id}>
                {getLocalizedText(c.title, locale)}
              </option>
            ))
          )}
        </select>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-amber-200 bg-white p-6 shadow-xs"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.titleAr}
              </label>
              <input
                type="text"
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.titleEn}
              </label>
              <input
                type="text"
                dir="ltr"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.descAr}
              </label>
              <textarea
                rows={2}
                value={descAr}
                onChange={(e) => setDescAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.descEn}
              </label>
              <textarea
                rows={2}
                dir="ltr"
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.lessonOrder}
              </label>
              <input
                type="number"
                min={1}
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 pt-5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              {dict.admin.content.isPublished}
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? dict.admin.content.saving : dict.admin.content.save}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {dict.admin.content.cancel}
            </button>
          </div>
        </form>
      )}

      {errorMessage && (
        <ErrorState
          title={dict.common.errorTitle}
          message={errorMessage}
          retryLabel={dict.common.retry}
          onRetry={() => {
            refetchCourses();
            refetchLessons();
          }}
        />
      )}

      {coursesLoading || lessonsLoading ? (
        <LoadingGrid count={2} />
      ) : (lessons ?? []).length > 0 ? (
        <div className="space-y-4">
          {(lessons ?? []).map((lesson) => {
            const isUploading = uploadingMediaLessonId === lesson._id;
            return (
              <div
                key={lesson._id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-amber-700">
                        {dict.courses.lessonOrder.replace('{order}', String(lesson.order))}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {getLocalizedText(lesson.title, locale)}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          lesson.isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {lesson.isPublished
                          ? dict.admin.content.published
                          : dict.admin.content.draft}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === lesson._id}
                      onClick={() => handleTogglePublish(lesson)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {lesson.isPublished
                        ? dict.admin.content.unpublish
                        : dict.admin.content.publish}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(lesson)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      {dict.admin.content.edit}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === lesson._id}
                      onClick={() => handleDeleteLesson(lesson._id)}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      {dict.admin.content.delete}
                    </button>
                  </div>
                </div>

                {/* Protected Video Upload & Admin Preview */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800">
                      {dict.admin.content.videoSection}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800">
                        {isUploading ? dict.admin.content.uploading : dict.admin.content.uploadVideo}
                        <input
                          type="file"
                          accept=".mp4,.webm,video/mp4,video/webm"
                          disabled={isUploading}
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            e.target.value = '';
                            void handleVideoUpload(lesson._id, f);
                          }}
                          className="hidden"
                        />
                      </label>
                      {lesson.sampleVideo && (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => handleVideoDelete(lesson._id)}
                          className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          {dict.admin.content.deleteVideo}
                        </button>
                      )}
                    </div>
                  </div>
                  {lesson.sampleVideo && (
                    <video
                      key={lesson.sampleVideo.storageKey}
                      controls
                      crossOrigin="use-credentials"
                      preload="metadata"
                      className="aspect-video max-h-60 w-full rounded-lg bg-slate-950"
                      src={getAdminLessonVideoPreviewUrl(lesson._id)}
                    />
                  )}
                </div>

                {/* Protected Educational Attachments */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800">
                      {dict.admin.content.attachmentsSection}
                    </p>
                    <label className="cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                      {isUploading ? dict.admin.content.uploading : dict.admin.content.uploadFile}
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx"
                        disabled={isUploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          e.target.value = '';
                          void handleFileUpload(lesson._id, f);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {lesson.attachments.length > 0 && (
                    <ul className="space-y-2">
                      {lesson.attachments.map((att) => (
                        <li
                          key={att._id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="truncate font-medium text-slate-800">
                            {att.originalName}
                          </span>
                          <div className="flex items-center gap-2">
                            <a
                              href={getAdminLessonFilePreviewUrl(lesson._id, att._id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {dict.admin.content.previewFile}
                            </a>
                            <button
                              type="button"
                              disabled={isUploading}
                              onClick={() => handleFileDelete(lesson._id, att._id)}
                              className="rounded border border-red-300 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50"
                            >
                              {dict.admin.content.deleteFile}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        !errorMessage && <EmptyState message={dict.admin.content.lessonsEmpty} />
      )}
    </div>
  );
}
