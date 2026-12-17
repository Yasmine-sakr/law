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
  fetchAdminStudentEnrollments,
  fetchAdminStudents,
  updateAdminEnrollment,
  updateAdminStudentActivation,
  updateAdminStudentApproval,
} from '@/lib/admin-api';
import type { AdminStudent, AdminStudentEnrollmentItem } from '@/types/admin';
import { useAuth } from '@/components/auth/AuthProvider';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';

interface AdminStudentsViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function AdminStudentsView({ locale, dict }: AdminStudentsViewProps) {
  const { refreshSession } = useAuth();
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Selected student detail & enrollments drawer
  const [selectedStudent, setSelectedStudent] = useState<AdminStudent | null>(null);
  const [studentEnrollments, setStudentEnrollments] = useState<AdminStudentEnrollmentItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [enrollCourseId, setEnrollCourseId] = useState('');
  const [enrollNotes, setEnrollNotes] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const fetcher = useCallback(async () => {
    const [students, courses] = await Promise.all([
      fetchAdminStudents({
        approvalStatus: approvalFilter === 'all' ? undefined : approvalFilter,
        isActive: activeFilter === 'all' ? undefined : activeFilter,
        search: searchQuery || undefined,
      }),
      fetchAdminCoursesOptions(),
    ]);
    return { students, courses };
  }, [approvalFilter, activeFilter, searchQuery]);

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

  const students = data?.students ?? [];
  const courses = data?.courses ?? [];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const loadStudentEnrollments = async (student: AdminStudent) => {
    setSelectedStudent(student);
    setDetailLoading(true);
    setEnrollCourseId(courses[0]?._id ?? '');
    setEnrollNotes('');
    try {
      const list = await fetchAdminStudentEnrollments(student._id);
      setStudentEnrollments(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApproval = async (id: string, nextStatus: 'approved' | 'rejected') => {
    if (actionBusyId) return;
    setActionBusyId(id);
    setFeedback(null);
    try {
      const updated = await updateAdminStudentApproval(id, nextStatus);
      setFeedback({
        type: 'success',
        text: `${updated.fullName} — ${dict.admin.students[nextStatus]}`,
      });
      if (selectedStudent?._id === id) setSelectedStudent(updated);
      refetch();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleActivation = async (id: string, nextActive: boolean) => {
    if (actionBusyId) return;
    setActionBusyId(id);
    setFeedback(null);
    try {
      const updated = await updateAdminStudentActivation(id, nextActive);
      setFeedback({
        type: 'success',
        text: `${updated.fullName} — ${nextActive ? dict.admin.students.active : dict.admin.students.inactive}`,
      });
      if (selectedStudent?._id === id) setSelectedStudent(updated);
      refetch();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleManualEnroll = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !enrollCourseId || enrolling) return;
    setEnrolling(true);
    setFeedback(null);
    try {
      await createAdminEnrollment({
        studentId: selectedStudent._id,
        courseId: enrollCourseId,
        ...(enrollNotes.trim() ? { notes: enrollNotes.trim() } : {}),
      });
      setEnrollNotes('');
      const list = await fetchAdminStudentEnrollments(selectedStudent._id);
      setStudentEnrollments(list);
      setFeedback({ type: 'success', text: dict.admin.students.enrollSubmit });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setEnrolling(false);
    }
  };

  const handleToggleEnrollment = async (
    enrollmentId: string,
    nextStatus: 'active' | 'revoked',
  ) => {
    if (!selectedStudent || actionBusyId) return;
    setActionBusyId(enrollmentId);
    setFeedback(null);
    try {
      await updateAdminEnrollment(enrollmentId, { status: nextStatus });
      const list = await fetchAdminStudentEnrollments(selectedStudent._id);
      setStudentEnrollments(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : dict.common.errorFallback,
      });
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">{dict.admin.students.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{dict.admin.students.subtitle}</p>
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

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:flex-wrap sm:items-center">
        <select
          value={approvalFilter}
          onChange={(e) =>
            setApprovalFilter(e.target.value as 'all' | 'pending' | 'approved' | 'rejected')
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">{dict.admin.students.allApprovals}</option>
          <option value="pending">{dict.admin.students.pending}</option>
          <option value="approved">{dict.admin.students.approved}</option>
          <option value="rejected">{dict.admin.students.rejected}</option>
        </select>

        <select
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value as 'all' | 'true' | 'false')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">{dict.admin.students.allActivation}</option>
          <option value="true">{dict.admin.students.active}</option>
          <option value="false">{dict.admin.students.inactive}</option>
        </select>

        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={dict.admin.students.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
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
      ) : students.length > 0 ? (
        <div className="space-y-3">
          {students.map((student) => (
            <div
              key={student._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{student.fullName}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      student.approvalStatus === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : student.approvalStatus === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {dict.admin.students[student.approvalStatus]}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      student.isActive
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {student.isActive
                      ? dict.admin.students.active
                      : dict.admin.students.inactive}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500" dir="ltr">
                  <span className="inline-block text-start">
                    @{student.username} · {student.email}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {student.approvalStatus !== 'approved' && (
                  <button
                    type="button"
                    disabled={actionBusyId === student._id}
                    onClick={() => handleApproval(student._id, 'approved')}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {dict.admin.students.approve}
                  </button>
                )}
                {student.approvalStatus !== 'rejected' && (
                  <button
                    type="button"
                    disabled={actionBusyId === student._id}
                    onClick={() => handleApproval(student._id, 'rejected')}
                    className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {dict.admin.students.reject}
                  </button>
                )}
                <button
                  type="button"
                  disabled={actionBusyId === student._id}
                  onClick={() => handleActivation(student._id, !student.isActive)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {student.isActive
                    ? dict.admin.students.deactivate
                    : dict.admin.students.activate}
                </button>
                <button
                  type="button"
                  onClick={() => loadStudentEnrollments(student)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {dict.admin.students.details}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !errorMessage && <EmptyState message={dict.admin.students.empty} />
      )}

      {/* Selected Student Details & Manual Enrollment Panel */}
      {selectedStudent && (
        <section className="rounded-2xl border border-amber-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{selectedStudent.fullName}</h2>
              <p className="text-xs text-slate-500" dir="ltr">
                <span className="inline-block text-start">
                  @{selectedStudent.username} · {selectedStudent.email}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStudent(null)}
              className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              ✕
            </button>
          </div>

          {/* Enroll Student Form */}
          <form onSubmit={handleManualEnroll} className="space-y-3 rounded-xl bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-900">
              {dict.admin.students.enrollStudentTitle}
            </h3>
            {courses.length === 0 ? (
              <p className="text-xs text-slate-500">{dict.admin.students.noCoursesAvailable}</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={enrollCourseId}
                  onChange={(e) => setEnrollCourseId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {getLocalizedText(c.title, locale)}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={enrollNotes}
                  onChange={(e) => setEnrollNotes(e.target.value)}
                  placeholder={dict.admin.students.notesPlaceholder}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={enrolling || !enrollCourseId}
                  className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {enrolling ? dict.admin.students.enrolling : dict.admin.students.enrollSubmit}
                </button>
              </div>
            )}
          </form>

          {/* Student's Enrollments List */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              {dict.admin.students.studentEnrollments}
            </h3>
            {detailLoading ? (
              <p className="text-sm text-slate-500">{dict.common.loading}</p>
            ) : studentEnrollments.length > 0 ? (
              <ul className="space-y-2">
                {studentEnrollments.map((enr) => (
                  <li
                    key={enr._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {getLocalizedText(enr.courseId?.title, locale)}
                      </p>
                      {enr.notes && <p className="text-xs text-slate-500">{enr.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          enr.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {dict.admin.enrollments[enr.status]}
                      </span>
                      <button
                        type="button"
                        disabled={actionBusyId === enr._id}
                        onClick={() =>
                          handleToggleEnrollment(
                            enr._id,
                            enr.status === 'active' ? 'revoked' : 'active',
                          )
                        }
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {enr.status === 'active'
                          ? dict.admin.enrollments.revoke
                          : dict.admin.enrollments.reactivate}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">{dict.admin.students.noStudentEnrollments}</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
