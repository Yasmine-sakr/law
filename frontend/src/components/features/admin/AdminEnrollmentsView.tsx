'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import {
  createAdminEnrollment,
  fetchAdminCoursesOptions,
  fetchAdminEnrollments,
  fetchAdminStudents,
  updateAdminEnrollment,
} from '@/lib/admin-api';
import { useAuth } from '@/components/auth/AuthProvider';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminEnrollmentsViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function AdminEnrollmentsView({ locale, dict }: AdminEnrollmentsViewProps) {
  const { refreshSession } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'revoked'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetcher = useCallback(async () => {
    const [enrollments, students, courses] = await Promise.all([
      fetchAdminEnrollments({
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: searchQuery || undefined,
      }),
      fetchAdminStudents({ approvalStatus: 'approved', isActive: 'true' }),
      fetchAdminCoursesOptions(),
    ]);
    return { enrollments, students, courses };
  }, [statusFilter, searchQuery]);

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

  const enrollments = data?.enrollments ?? [];
  const eligibleStudents = data?.students ?? [];
  const courses = data?.courses ?? [];

  const selectedStudentId = studentId || eligibleStudents[0]?._id || '';
  const selectedCourseId = courseId || courses[0]?._id || '';

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !selectedCourseId || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await createAdminEnrollment({
        studentId: selectedStudentId,
        courseId: selectedCourseId,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      setNotes('');
      setFeedback({ type: 'success', text: dict.admin.students.enrollSubmit });
      refetch();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusToggle = async (id: string, nextStatus: 'active' | 'revoked') => {
    if (busyId) return;
    setBusyId(id);
    setFeedback(null);
    try {
      await updateAdminEnrollment(id, { status: nextStatus });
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
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">{dict.admin.enrollments.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{dict.admin.enrollments.subtitle}</p>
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

      {/* Manual Enrollment Form */}
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h2 className="text-base font-bold text-slate-900">
          {dict.admin.enrollments.newEnrollmentTitle}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={selectedStudentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {eligibleStudents.length === 0 ? (
              <option value="">{dict.admin.students.empty}</option>
            ) : (
              eligibleStudents.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.fullName} (@{s.username})
                </option>
              ))
            )}
          </select>

          <select
            value={selectedCourseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {courses.length === 0 ? (
              <option value="">{dict.admin.students.noCoursesAvailable}</option>
            ) : (
              courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {getLocalizedText(c.title, locale)}
                </option>
              ))
            )}
          </select>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={dict.admin.students.notesPlaceholder}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            disabled={submitting || !selectedStudentId || !selectedCourseId}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {submitting ? dict.admin.students.enrolling : dict.admin.students.enrollSubmit}
          </button>
        </div>
      </form>

      {/* Filter & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'revoked')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">{dict.admin.enrollments.allStatuses}</option>
          <option value="active">{dict.admin.enrollments.active}</option>
          <option value="revoked">{dict.admin.enrollments.revoked}</option>
        </select>

        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={dict.admin.enrollments.searchPlaceholder}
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
      ) : enrollments.length > 0 ? (
        <div className="space-y-3">
          {enrollments.map((enr) => (
            <div
              key={enr._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {enr.studentId?.fullName}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      enr.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {dict.admin.enrollments[enr.status]}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {getLocalizedText(enr.courseId?.title, locale)}
                </p>
                {enr.notes && (
                  <p className="mt-1 text-xs text-slate-500">
                    {dict.admin.enrollments.notes}: {enr.notes}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={busyId === enr._id}
                onClick={() =>
                  handleStatusToggle(enr._id, enr.status === 'active' ? 'revoked' : 'active')
                }
                className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                  enr.status === 'active'
                    ? 'border border-red-300 bg-white text-red-700 hover:bg-red-50'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {enr.status === 'active'
                  ? dict.admin.enrollments.revoke
                  : dict.admin.enrollments.reactivate}
              </button>
            </div>
          ))}
        </div>
      ) : (
        !errorMessage && <EmptyState message={dict.admin.enrollments.empty} />
      )}
    </div>
  );
}
