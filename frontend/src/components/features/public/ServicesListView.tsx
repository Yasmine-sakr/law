'use client';

import { useCallback, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { fetchPublicServices } from '@/lib/public-api';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';
import { ServiceCard } from './ServiceCard';

interface ServicesListViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function ServicesListView({ locale, dict }: ServicesListViewProps) {
  const [page, setPage] = useState(1);
  const fetcher = useCallback(() => fetchPublicServices({ page, limit: 9 }), [page]);
  const { data, loading, error, refetch } = useAsyncQuery(fetcher);
  const errorMessage = error
    ? error instanceof Error
      ? error.message
      : dict.common.errorFallback
    : null;

  const services = data?.services ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">{dict.services.title}</h1>
        <p className="mt-2 max-w-2xl text-base text-slate-600">{dict.services.subtitle}</p>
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
      ) : services.length > 0 ? (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard
                key={service._id}
                service={service}
                locale={locale}
                viewDetailsLabel={dict.common.viewDetails}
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
        !errorMessage && <EmptyState message={dict.services.empty} />
      )}
    </div>
  );
}
