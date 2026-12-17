'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError } from '@/lib/api';
import {
  fetchAdminConsultationById,
  fetchAdminConsultations,
  updateAdminConsultation,
} from '@/lib/admin-api';
import type { AdminConsultation, ConsultationStatus } from '@/types/admin';
import { useAuth } from '@/components/auth/AuthProvider';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminConsultationsViewProps {
  dict: Dictionary;
}

const ALLOWED_TRANSITIONS: Record<ConsultationStatus, readonly ConsultationStatus[]> = {
  pending: ['pending', 'reviewed', 'contacted', 'closed'],
  reviewed: ['reviewed', 'contacted', 'closed', 'pending'],
  contacted: ['contacted', 'closed', 'reviewed'],
  closed: ['closed', 'reviewed', 'contacted'],
};

export function AdminConsultationsView({ dict }: AdminConsultationsViewProps) {
  const { refreshSession } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'all' | ConsultationStatus>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<AdminConsultation | null>(null);
  const [editStatus, setEditStatus] = useState<ConsultationStatus>('pending');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetcher = useCallback(
    () =>
      fetchAdminConsultations({
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: searchQuery || undefined,
        page,
        limit: 10,
      }),
    [statusFilter, searchQuery, page],
  );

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

  const consultations = data?.consultations ?? [];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  const handleSelect = async (id: string) => {
    setFeedback(null);
    try {
      const detail = await fetchAdminConsultationById(id);
      setSelected(detail);
      setEditStatus(detail.status);
      setEditNotes(detail.adminNotes ?? '');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await updateAdminConsultation(selected._id, {
        status: editStatus,
        adminNotes: editNotes,
      });
      setSelected(updated);
      setEditStatus(updated.status);
      setEditNotes(updated.adminNotes ?? '');
      setFeedback({ type: 'success', text: dict.admin.consultations.savedMessage });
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

  const allowedStatusOptions = selected ? ALLOWED_TRANSITIONS[selected.status] : [];

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">{dict.admin.consultations.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{dict.admin.consultations.subtitle}</p>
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

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | ConsultationStatus);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">{dict.admin.consultations.allStatuses}</option>
          {(['pending', 'reviewed', 'contacted', 'closed'] as const).map((s) => (
            <option key={s} value={s}>
              {dict.admin.consultations.statuses[s]}
            </option>
          ))}
        </select>

        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={dict.admin.consultations.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            {dict.courses.searchButton}
          </button>
        </form>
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
      ) : consultations.length > 0 ? (
        <>
          <div className="space-y-3">
            {consultations.map((c) => (
              <div
                key={c._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{c.fullName}</h3>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                      {dict.admin.consultations.statuses[c.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {c.consultationType} · {c.preferredDate} ({c.preferredTime})
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
                    <span className="inline-block text-start">
                      {c.phone} · {c.email}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelect(c._id)}
                  className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {dict.common.viewDetails}
                </button>
              </div>
            ))}
          </div>
          <Pagination
            meta={data?.meta}
            page={page}
            onPageChange={setPage}
            previousLabel={dict.common.previous}
            nextLabel={dict.common.next}
            pageOfTemplate={dict.common.pageOf}
          />
        </>
      ) : (
        !errorMessage && <EmptyState message={dict.admin.consultations.empty} />
      )}

      {/* Detail & Status Update Panel */}
      {selected && (
        <section className="rounded-2xl border border-amber-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {dict.admin.consultations.detailsTitle}
            </h2>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              ✕
            </button>
          </div>

          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">{dict.consultation.fullName}</dt>
              <dd className="mt-1 font-medium text-slate-900">{selected.fullName}</dd>
            </div>
            <div>
              <dt className="text-slate-500">{dict.consultation.consultationType}</dt>
              <dd className="mt-1 font-medium text-slate-900">{selected.consultationType}</dd>
            </div>
            <div>
              <dt className="text-slate-500">{dict.consultation.phone}</dt>
              <dd className="mt-1 font-medium text-slate-900" dir="ltr">
                <span className="inline-block text-start">{selected.phone}</span>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{dict.consultation.email}</dt>
              <dd className="mt-1 font-medium text-slate-900" dir="ltr">
                <span className="inline-block text-start">{selected.email}</span>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{dict.consultation.preferredDate}</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {selected.preferredDate} · {selected.preferredTime}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-semibold text-slate-900">{dict.consultation.description}</p>
            <p className="mt-1 whitespace-pre-line">{selected.description}</p>
          </div>

          <form onSubmit={handleSave} className="space-y-4 border-t border-slate-100 pt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {dict.admin.consultations.statusLabel}
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ConsultationStatus)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {allowedStatusOptions.map((st) => (
                    <option key={st} value={st}>
                      {dict.admin.consultations.statuses[st]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {dict.admin.consultations.adminNotesLabel}
              </label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder={dict.admin.consultations.adminNotesPlaceholder}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {saving ? dict.admin.consultations.saving : dict.admin.consultations.saveChanges}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
