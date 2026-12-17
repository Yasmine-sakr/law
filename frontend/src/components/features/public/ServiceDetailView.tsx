'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError, getPublicMediaUrl } from '@/lib/api';
import { getLocalizedText } from '@/lib/i18n-helpers';
import { fetchPublicServiceById } from '@/lib/public-api';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';
import { EmptyState, ErrorState, LoadingDetail } from '@/components/ui/StateBlocks';

interface ServiceDetailViewProps {
  id: string;
  locale: Locale;
  dict: Dictionary;
}

export function ServiceDetailView({ id, locale, dict }: ServiceDetailViewProps) {
  const fetcher = useCallback(() => fetchPublicServiceById(id), [id]);
  const { data: service, loading, error, refetch } = useAsyncQuery(fetcher);

  const isNotFound =
    error instanceof ApiClientError && (error.status === 404 || error.status === 400);
  const errorMessage =
    error && !isNotFound
      ? error instanceof Error
        ? error.message
        : dict.common.errorFallback
      : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Link
        href={`/${locale}/services`}
        className="inline-flex items-center text-sm font-medium text-amber-700 hover:text-amber-800"
      >
        <DirectionalArrow direction="back" /> {dict.services.backToList}
      </Link>

      <div className="mt-6">
        {loading && <LoadingDetail />}
        {isNotFound && <EmptyState message={dict.common.notFoundDescription} />}
        {errorMessage && (
          <ErrorState
            title={dict.common.errorTitle}
            message={errorMessage}
            retryLabel={dict.common.retry}
            onRetry={refetch}
          />
        )}

        {!loading && service && (
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {getPublicMediaUrl(service.image?.storageKey) && (
              <img
                src={getPublicMediaUrl(service.image?.storageKey)!}
                alt={getLocalizedText(service.title, locale)}
                className="h-64 w-full object-cover sm:h-80"
              />
            )}
            <div className="p-6 sm:p-8">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {getLocalizedText(service.title, locale)}
              </h1>
              <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-700">
                {getLocalizedText(service.description, locale)}
              </p>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
