'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError, getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import {
  createAdminLawyer,
  deleteAdminLawyer,
  fetchAdminLawyers,
  updateAdminLawyer,
} from '@/lib/admin-api';
import type { AdminLawyer } from '@/types/admin';
import { useAuth } from '@/components/auth/AuthProvider';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminLawyersViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function AdminLawyersView({ locale, dict }: AdminLawyersViewProps) {
  const { refreshSession } = useAuth();
  const [editing, setEditing] = useState<AdminLawyer | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [profTitleAr, setProfTitleAr] = useState('');
  const [profTitleEn, setProfTitleEn] = useState('');
  const [specAr, setSpecAr] = useState('');
  const [specEn, setSpecEn] = useState('');
  const [bioAr, setBioAr] = useState('');
  const [bioEn, setBioEn] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [qualAr, setQualAr] = useState('');
  const [qualEn, setQualEn] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetcher = useCallback(() => fetchAdminLawyers(), []);
  const { data: lawyers, loading, error, refetch } = useAsyncQuery(fetcher);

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
    setNameAr('');
    setNameEn('');
    setProfTitleAr('');
    setProfTitleEn('');
    setSpecAr('');
    setSpecEn('');
    setBioAr('');
    setBioEn('');
    setExperienceYears('');
    setQualAr('');
    setQualEn('');
    setDisplayOrder('0');
    setIsPublished(true);
    setIsFeatured(false);
    setRemoveProfileImage(false);
    setImageFile(null);
    setFeedback(null);
    setShowForm(true);
  };

  const openEdit = (lawyer: AdminLawyer) => {
    setEditing(lawyer);
    setNameAr(lawyer.name.ar ?? '');
    setNameEn(lawyer.name.en ?? '');
    setProfTitleAr(lawyer.professionalTitle.ar ?? '');
    setProfTitleEn(lawyer.professionalTitle.en ?? '');
    setSpecAr(lawyer.specialization.ar ?? '');
    setSpecEn(lawyer.specialization.en ?? '');
    setBioAr(lawyer.bio.ar ?? '');
    setBioEn(lawyer.bio.en ?? '');
    setExperienceYears(
      lawyer.experienceYears !== undefined ? String(lawyer.experienceYears) : '',
    );
    setQualAr((lawyer.qualifications?.ar ?? []).join('\n'));
    setQualEn((lawyer.qualifications?.en ?? []).join('\n'));
    setDisplayOrder(String(lawyer.displayOrder ?? 0));
    setIsPublished(lawyer.isPublished);
    setIsFeatured(lawyer.isFeatured);
    setRemoveProfileImage(false);
    setImageFile(null);
    setFeedback(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (
      (!nameAr.trim() && !nameEn.trim()) ||
      (!profTitleAr.trim() && !profTitleEn.trim()) ||
      (!specAr.trim() && !specEn.trim()) ||
      (!bioAr.trim() && !bioEn.trim())
    ) {
      setFeedback({ type: 'error', text: dict.admin.content.bilingualRequired });
      return;
    }

    const formData = new FormData();
    formData.append('name', JSON.stringify({ ar: nameAr.trim(), en: nameEn.trim() }));
    formData.append(
      'professionalTitle',
      JSON.stringify({ ar: profTitleAr.trim(), en: profTitleEn.trim() }),
    );
    formData.append('specialization', JSON.stringify({ ar: specAr.trim(), en: specEn.trim() }));
    formData.append('bio', JSON.stringify({ ar: bioAr.trim(), en: bioEn.trim() }));
    if (experienceYears.trim() !== '') {
      formData.append('experienceYears', String(Math.max(0, Number(experienceYears) || 0)));
    }
    formData.append(
      'qualifications',
      JSON.stringify({
        ar: qualAr
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        en: qualEn
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    );
    formData.append('displayOrder', String(Math.max(0, Number(displayOrder) || 0)));
    formData.append('isPublished', String(isPublished));
    formData.append('isFeatured', String(isFeatured));
    if (editing && removeProfileImage && !imageFile) {
      formData.append('removeProfileImage', 'true');
    }
    if (imageFile) {
      formData.append('profileImage', imageFile);
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (editing) {
        await updateAdminLawyer(editing._id, formData);
      } else {
        await createAdminLawyer(formData);
      }
      setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.lawyerSaved });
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

  const handleTogglePublish = async (lawyer: AdminLawyer) => {
    if (busyId) return;
    setBusyId(lawyer._id);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('isPublished', String(!lawyer.isPublished));
      await updateAdminLawyer(lawyer._id, formData);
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
      await deleteAdminLawyer(id);
      if (editing?._id === id) setShowForm(false);
      setFeedback({ type: 'success', text: dict.admin.content.lawyerDeleted });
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
          <h1 className="text-2xl font-bold text-slate-900">{dict.admin.content.lawyersTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{dict.admin.content.lawyersSubtitle}</p>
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
                {dict.admin.content.nameAr}
              </label>
              <input
                type="text"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.nameEn}
              </label>
              <input
                type="text"
                dir="ltr"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.profTitleAr}
              </label>
              <input
                type="text"
                value={profTitleAr}
                onChange={(e) => setProfTitleAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.profTitleEn}
              </label>
              <input
                type="text"
                dir="ltr"
                value={profTitleEn}
                onChange={(e) => setProfTitleEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.specAr}
              </label>
              <input
                type="text"
                value={specAr}
                onChange={(e) => setSpecAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.specEn}
              </label>
              <input
                type="text"
                dir="ltr"
                value={specEn}
                onChange={(e) => setSpecEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.bioAr}
              </label>
              <textarea
                rows={3}
                value={bioAr}
                onChange={(e) => setBioAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.bioEn}
              </label>
              <textarea
                rows={3}
                dir="ltr"
                value={bioEn}
                onChange={(e) => setBioEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.qualAr}
              </label>
              <textarea
                rows={2}
                value={qualAr}
                onChange={(e) => setQualAr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.qualEn}
              </label>
              <textarea
                rows={2}
                dir="ltr"
                value={qualEn}
                onChange={(e) => setQualEn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-start text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4 sm:items-center">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.content.experienceYears}
              </label>
              <input
                type="number"
                min={0}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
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
            {editing?.profileImage && !imageFile && (
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={removeProfileImage}
                  onChange={(e) => setRemoveProfileImage(e.target.checked)}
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
      ) : (lawyers ?? []).length > 0 ? (
        <div className="space-y-3">
          {(lawyers ?? []).map((lawyer) => {
            const imgUrl = getPublicMediaUrl(lawyer.profileImage?.storageKey);
            return (
              <div
                key={lawyer._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt={getLocalizedText(lawyer.name, locale)}
                      className="h-14 w-14 shrink-0 rounded-full object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {getLocalizedText(lawyer.name, locale)}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          lawyer.isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {lawyer.isPublished
                          ? dict.admin.content.published
                          : dict.admin.content.draft}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {getLocalizedText(lawyer.professionalTitle, locale)} ·{' '}
                      {getLocalizedText(lawyer.specialization, locale)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === lawyer._id}
                    onClick={() => handleTogglePublish(lawyer)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {lawyer.isPublished
                      ? dict.admin.content.unpublish
                      : dict.admin.content.publish}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(lawyer)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {dict.admin.content.edit}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === lawyer._id}
                    onClick={() => handleDelete(lawyer._id)}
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
        !errorMessage && <EmptyState message={dict.admin.content.lawyersEmpty} />
      )}
    </div>
  );
}
