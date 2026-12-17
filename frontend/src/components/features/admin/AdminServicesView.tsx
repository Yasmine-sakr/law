'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError, getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import {
  createAdminService,
  deleteAdminService,
  fetchAdminServices,
  updateAdminService,
} from '@/lib/admin-api';
import type { AdminService } from '@/types/admin';
import { useAuth } from '@/components/auth/AuthProvider';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminServicesViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function AdminServicesView({ locale, dict }: AdminServicesViewProps) {
  const { refreshSession } = useAuth();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<AdminService | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [removeImage, setRemoveImage] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetcher = useCallback(() => fetchAdminServices(), []);
  const { data: services, loading, error, refetch } = useAsyncQuery(fetcher);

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

  const openCreate = () => {
    setEditing(null);
    setTitleAr('');
    setTitleEn('');
    setDescAr('');
    setDescEn('');
    setDisplayOrder('0');
    setIsPublished(true);
    setIsFeatured(false);
    setRemoveImage(false);
    setImageFile(null);
    setFeedback(null);
    setShowForm(true);
  };

  const openEdit = (service: AdminService) => {
    setEditing(service);
    setTitleAr(service.title.ar ?? '');
    setTitleEn(service.title.en ?? '');
    setDescAr(service.description.ar ?? '');
    setDescEn(service.description.en ?? '');
    setDisplayOrder(String(service.displayOrder ?? 0));
    setIsPublished(service.isPublished);
    setIsFeatured(service.isFeatured);
    setRemoveImage(false);
    setImageFile(null);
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

    const formData = new FormData();
    formData.append('title', JSON.stringify({ ar: titleAr.trim(), en: titleEn.trim() }));
    formData.append('description', JSON.stringify({ ar: descAr.trim(), en: descEn.trim() }));
    formData.append('displayOrder', String(Math.max(0, Number(displayOrder) || 0)));
    formData.append('isPublished', String(isPublished));
    formData.append('isFeatured', String(isFeatured));
    if (editing && removeImage && !imageFile) {
      formData.append('removeImage', 'true');
    }
    if (imageFile) {
      formData.append('image', imageFile);
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await updateAdminService(editing._id, formData);
      } else {
        await createAdminService(formData);
      }
      setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.serviceSaved });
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

  const handleTogglePublish = async (service: AdminService) => {
    if (busyId) return;
    setBusyId(service._id);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('isPublished', String(!service.isPublished));
      await updateAdminService(service._id, formData);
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
      await deleteAdminService(id);
      if (editing?._id === id) setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.serviceDeleted });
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

  const filtered = (services ?? []).filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (s.title.ar ?? '').toLowerCase().includes(q) ||
      (s.title.en ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{dict.admin.content.servicesTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{dict.admin.content.servicesSubtitle}</p>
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>

          <div className="grid gap-4 sm:grid-cols-3 sm:items-center">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.displayOrder}
              </label>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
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
            <label className="flex items-center gap-2 pt-5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              {dict.admin.content.isFeatured}
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              {dict.admin.content.imageUpload}
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full text-sm text-slate-600"
            />
            {editing?.image && !imageFile && (
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={removeImage}
                  onChange={(e) => setRemoveImage(e.target.checked)}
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

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={dict.courses.searchPlaceholder}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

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
      ) : filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((service) => {
            const imgUrl = getPublicMediaUrl(service.image?.storageKey);
            return (
              <div
                key={service._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt={getLocalizedText(service.title, locale)}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {getLocalizedText(service.title, locale)}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          service.isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {service.isPublished
                          ? dict.admin.content.published
                          : dict.admin.content.draft}
                      </span>
                      {service.isFeatured && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          {dict.admin.content.featured}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                      {getLocalizedText(service.description, locale)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === service._id}
                    onClick={() => handleTogglePublish(service)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {service.isPublished
                      ? dict.admin.content.unpublish
                      : dict.admin.content.publish}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(service)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {dict.admin.content.edit}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === service._id}
                    onClick={() => handleDelete(service._id)}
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
        !errorMessage && <EmptyState message={dict.admin.content.servicesEmpty} />
      )}
    </div>
  );
}
