'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError, getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import {
  createAdminCourse,
  deleteAdminCourse,
  fetchAdminCourses,
  fetchAdminLawyers,
  updateAdminCourse,
} from '@/lib/admin-api';
import type { AdminCourse } from '@/types/admin';
import { useAuth } from '@/components/auth/AuthProvider';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminCoursesViewProps {
  locale: Locale;
  dict: Dictionary;
}

const SLUG_REGEX = /^[a-z0-9-]+$/;

export function AdminCoursesView({ locale, dict }: AdminCoursesViewProps) {
  const { refreshSession } = useAuth();
  const [editing, setEditing] = useState<AdminCourse | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [slug, setSlug] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [instructorId, setInstructorId] = useState('');
  const [instructorNameAr, setInstructorNameAr] = useState('');
  const [instructorNameEn, setInstructorNameEn] = useState('');
  const [durationAr, setDurationAr] = useState('');
  const [durationEn, setDurationEn] = useState('');
  const [pricingType, setPricingType] = useState<'free' | 'paid'>('free');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('EGP');
  const [isPublished, setIsPublished] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [removeThumbnail, setRemoveThumbnail] = useState(false);
  const [thumbFile, setThumbFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetcher = useCallback(async () => {
    const [courses, lawyers] = await Promise.all([
      fetchAdminCourses(),
      fetchAdminLawyers(),
    ]);
    return { courses, lawyers };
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

  const courses = data?.courses ?? [];
  const lawyers = data?.lawyers ?? [];

  const openCreate = () => {
    setEditing(null);
    setTitleAr('');
    setTitleEn('');
    setSlug('');
    setDescAr('');
    setDescEn('');
    setInstructorId('');
    setInstructorNameAr('');
    setInstructorNameEn('');
    setDurationAr('');
    setDurationEn('');
    setPricingType('free');
    setPrice('');
    setCurrency('EGP');
    setIsPublished(false);
    setIsFeatured(false);
    setRemoveThumbnail(false);
    setThumbFile(null);
    setFeedback(null);
    setShowForm(true);
  };

  const openEdit = (course: AdminCourse) => {
    setEditing(course);
    setTitleAr(course.title.ar ?? '');
    setTitleEn(course.title.en ?? '');
    setSlug(course.slug);
    setDescAr(course.description.ar ?? '');
    setDescEn(course.description.en ?? '');
    const instId =
      typeof course.instructorId === 'string'
        ? course.instructorId
        : course.instructorId?._id ?? '';
    setInstructorId(instId);
    setInstructorNameAr(course.instructorName?.ar ?? '');
    setInstructorNameEn(course.instructorName?.en ?? '');
    setDurationAr(course.duration?.ar ?? '');
    setDurationEn(course.duration?.en ?? '');
    setPricingType(course.pricingType);
    setPrice(course.price !== undefined ? String(course.price) : '');
    setCurrency(course.currency || 'EGP');
    setIsPublished(course.isPublished);
    setIsFeatured(course.isFeatured);
    setRemoveThumbnail(false);
    setThumbFile(null);
    setFeedback(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if ((!titleAr.trim() && !titleEn.trim()) || (!descAr.trim() && !descEn.trim())) {
      setFeedback({ type: 'error', text: dict.admin.content.bilingualRequired });
      return;
    }

    const cleanSlug = slug.trim().toLowerCase();
    if (!SLUG_REGEX.test(cleanSlug) || cleanSlug.length < 2) {
      setFeedback({ type: 'error', text: dict.admin.content.slugInvalid });
      return;
    }

    const numericPrice = price.trim() !== '' ? Number(price) : undefined;
    if (pricingType === 'free' && numericPrice !== undefined && numericPrice > 0) {
      setFeedback({ type: 'error', text: dict.admin.content.freePriceError });
      return;
    }

    const formData = new FormData();
    formData.append('title', JSON.stringify({ ar: titleAr.trim(), en: titleEn.trim() }));
    formData.append('slug', cleanSlug);
    formData.append('description', JSON.stringify({ ar: descAr.trim(), en: descEn.trim() }));
    if (instructorId) {
      formData.append('instructorId', instructorId);
    } else if (editing) {
      formData.append('instructorId', '');
    }
    if (instructorNameAr.trim() || instructorNameEn.trim()) {
      formData.append(
        'instructorName',
        JSON.stringify({ ar: instructorNameAr.trim(), en: instructorNameEn.trim() }),
      );
    }
    if (durationAr.trim() || durationEn.trim()) {
      formData.append(
        'duration',
        JSON.stringify({ ar: durationAr.trim(), en: durationEn.trim() }),
      );
    }
    formData.append('pricingType', pricingType);
    if (pricingType === 'paid' && numericPrice !== undefined && !Number.isNaN(numericPrice)) {
      formData.append('price', String(numericPrice));
    }
    formData.append('currency', currency.trim().toUpperCase() || 'EGP');
    formData.append('isPublished', String(isPublished));
    formData.append('isFeatured', String(isFeatured));
    if (editing && removeThumbnail && !thumbFile) {
      formData.append('removeThumbnail', 'true');
    }
    if (thumbFile) {
      formData.append('thumbnail', thumbFile);
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await updateAdminCourse(editing._id, formData);
      } else {
        await createAdminCourse(formData);
      }
      setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.courseSaved });
      refetch();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (course: AdminCourse) => {
    if (busyId) return;
    setBusyId(course._id);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('isPublished', String(!course.isPublished));
      await updateAdminCourse(course._id, formData);
      refetch();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (busyId || !window.confirm(dict.admin.content.confirmDelete)) return;
    setBusyId(id);
    setFeedback(null);
    try {
      await deleteAdminCourse(id);
      if (editing?._id === id) setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.courseDeleted });
      refetch();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{dict.admin.content.coursesTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{dict.admin.content.coursesSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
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
                {dict.admin.content.slugLabel}
              </label>
              <input
                type="text"
                dir="ltr"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="commercial-law-101"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.instructorSelect}
              </label>
              <select
                value={instructorId}
                onChange={(e) => setInstructorId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">{dict.admin.content.noInstructor}</option>
                {lawyers.map((l) => (
                  <option key={l._id} value={l._id}>
                    {getLocalizedText(l.name, locale)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.instructorNameAr}
              </label>
              <input
                type="text"
                value={instructorNameAr}
                onChange={(e) => setInstructorNameAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.instructorNameEn}
              </label>
              <input
                type="text"
                dir="ltr"
                value={instructorNameEn}
                onChange={(e) => setInstructorNameEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.descAr}
              </label>
              <textarea
                rows={3}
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
                rows={3}
                dir="ltr"
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.durationAr}
              </label>
              <input
                type="text"
                value={durationAr}
                onChange={(e) => setDurationAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.durationEn}
              </label>
              <input
                type="text"
                dir="ltr"
                value={durationEn}
                onChange={(e) => setDurationEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4 sm:items-center">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.pricingType}
              </label>
              <select
                value={pricingType}
                onChange={(e) => setPricingType(e.target.value as 'free' | 'paid')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="free">{dict.courses.free}</option>
                <option value="paid">{dict.courses.paid}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.priceLabel}
              </label>
              <input
                type="number"
                min={0}
                disabled={pricingType === 'free'}
                value={pricingType === 'free' ? '' : price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.currencyLabel}
              </label>
              <input
                type="text"
                dir="ltr"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div className="flex flex-col gap-2 pt-4 text-sm text-slate-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                {dict.admin.content.isPublished}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                {dict.admin.content.isFeatured}
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              {dict.admin.content.imageUpload}
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setThumbFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm text-slate-600"
            />
            {editing?.thumbnail && !thumbFile && (
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={removeThumbnail}
                  onChange={(e) => setRemoveThumbnail(e.target.checked)}
                />
                {dict.admin.content.removeImage}
              </label>
            )}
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
          onRetry={refetch}
        />
      )}

      {loading ? (
        <LoadingGrid count={3} />
      ) : courses.length > 0 ? (
        <div className="space-y-3">
          {courses.map((course) => {
            const thumbUrl = getPublicMediaUrl(course.thumbnail?.storageKey);
            return (
              <div
                key={course._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {thumbUrl && (
                    <img
                      src={thumbUrl}
                      alt={getLocalizedText(course.title, locale)}
                      className="h-14 w-20 shrink-0 rounded-xl object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {getLocalizedText(course.title, locale)}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          course.isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {course.isPublished
                          ? dict.admin.content.published
                          : dict.admin.content.draft}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {course.pricingType === 'free'
                          ? dict.courses.free
                          : `${course.price ?? '—'} ${course.currency}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500" dir="ltr">
                      <span className="inline-block text-start">/{course.slug}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={`/${locale}/admin/lessons?courseId=${course._id}`}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    {dict.admin.content.manageLessons}
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === course._id}
                    onClick={() => handleTogglePublish(course)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {course.isPublished
                      ? dict.admin.content.unpublish
                      : dict.admin.content.publish}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(course)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {dict.admin.content.edit}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === course._id}
                    onClick={() => handleDelete(course._id)}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    {dict.admin.content.delete}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        !errorMessage && <EmptyState message={dict.admin.content.coursesEmpty} />
      )}
    </div>
  );
}
