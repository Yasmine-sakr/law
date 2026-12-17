'use client';

import { useCallback, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { fetchPublicLawyers } from '@/lib/public-api';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';
import { LawyerCard } from './LawyerCard';

interface LawyersListViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function LawyersListView({ locale, dict }: LawyersListViewProps) {
  const [page, setPage] = useState(1);
  const fetcher = useCallback(() => fetchPublicLawyers({ page, limit: 9 }), [page]);
  const { data, loading, error, refetch } = useAsyncQuery(fetcher);
  const errorMessage = error
    ? error instanceof Error
      ? error.message
      : dict.common.errorFallback
    : null;

  const lawyers = data?.lawyers ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">{dict.lawyers.title}</h1>
        <p className="mt-2 max-w-2xl text-base text-slate-600">{dict.lawyers.subtitle}</p>
      </header>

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
      ) : lawyers.length > 0 ? (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {lawyers.map((lawyer) => (
              <LawyerCard
                key={lawyer._id}
                lawyer={lawyer}
                locale={locale}
                viewDetailsLabel={dict.common.viewDetails}
                experienceTemplate={dict.lawyers.experienceYears}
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
        !errorMessage && <EmptyState message={dict.lawyers.empty} />
      )}
    </div>
  );
}
