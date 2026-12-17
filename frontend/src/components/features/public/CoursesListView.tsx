'use client';

import { useCallback, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { fetchPublicCourses } from '@/lib/public-api';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';
import { CourseCard } from './CourseCard';

interface CoursesListViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function CoursesListView({ locale, dict }: CoursesListViewProps) {
  const [page, setPage] = useState(1);
  const [pricingType, setPricingType] = useState<'all' | 'free' | 'paid'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetcher = useCallback(
    () =>
      fetchPublicCourses({
        page,
        limit: 9,
        pricingType: pricingType === 'all' ? undefined : pricingType,
        search: searchQuery || undefined,
      }),
    [page, pricingType, searchQuery],
  );
  const { data, loading, error, refetch } = useAsyncQuery(fetcher);
  const errorMessage = error
    ? error instanceof Error
      ? error.message
      : dict.common.errorFallback
    : null;

  const courses = data?.courses ?? [];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">{dict.courses.title}</h1>
        <p className="mt-2 max-w-2xl text-base text-slate-600">{dict.courses.subtitle}</p>
      </header>

      {/* Search & Pricing Filter */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', 'free', 'paid'] as const).map((filter) => {
            const label =
              filter === 'all'
                ? dict.courses.filterAll
                : filter === 'free'
                  ? dict.courses.filterFree
                  : dict.courses.filterPaid;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => {
                  setPricingType(filter);
                  setPage(1);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  pricingType === filter
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={dict.courses.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none sm:w-64"
          />
          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-700"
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
        <LoadingGrid count={6} />
      ) : courses.length > 0 ? (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard
                key={course._id}
                course={course}
                locale={locale}
                labels={{
                  free: dict.courses.free,
                  paid: dict.courses.paid,
                  viewDetails: dict.common.viewDetails,
                }}
              />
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
        !errorMessage && <EmptyState message={dict.courses.empty} />
      )}
    </div>
  );
}
