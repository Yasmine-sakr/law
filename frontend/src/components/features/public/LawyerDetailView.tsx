'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { ApiClientError, getPublicMediaUrl } from '@/lib/api';
import { getLocalizedList, getLocalizedText } from '@/lib/i18n-helpers';
import { fetchPublicLawyerById } from '@/lib/public-api';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';
import { EmptyState, ErrorState, LoadingDetail } from '@/components/ui/StateBlocks';

interface LawyerDetailViewProps {
  id: string;
  locale: Locale;
  dict: Dictionary;
}

export function LawyerDetailView({ id, locale, dict }: LawyerDetailViewProps) {
  const fetcher = useCallback(() => fetchPublicLawyerById(id), [id]);
  const { data: lawyer, loading, error, refetch } = useAsyncQuery(fetcher);

  const isNotFound =
    error instanceof ApiClientError && (error.status === 404 || error.status === 400);
  const errorMessage =
    error && !isNotFound
      ? error instanceof Error
        ? error.message
        : dict.common.errorFallback
      : null;

  const qualifications = lawyer ? getLocalizedList(lawyer.qualifications, locale) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Link
        href={`/${locale}/lawyers`}
        className="inline-flex items-center text-sm font-medium text-amber-700 hover:text-amber-800"
      >
        <DirectionalArrow direction="back" /> {dict.lawyers.backToList}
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

        {!loading && lawyer && (
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              {getPublicMediaUrl(lawyer.profileImage?.storageKey) ? (
                <img
                  src={getPublicMediaUrl(lawyer.profileImage?.storageKey)!}
                  alt={getLocalizedText(lawyer.name, locale)}
                  className="h-32 w-32 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-2xl font-bold text-slate-400">
                  {getLocalizedText(lawyer.name, locale).slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {getLocalizedText(lawyer.name, locale)}
                </h1>
                <p className="mt-1 text-base font-medium text-amber-700">
                  {getLocalizedText(lawyer.professionalTitle, locale)}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  <span className="font-semibold">{dict.lawyers.specialization}: </span>
                  {getLocalizedText(lawyer.specialization, locale)}
                </p>
                {lawyer.experienceYears !== undefined && (
                  <p className="mt-1 text-sm text-slate-500">
                    {dict.lawyers.experienceYears.replace('{years}', String(lawyer.experienceYears))}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6">
              <h2 className="text-lg font-semibold text-slate-900">{dict.lawyers.biography}</h2>
              <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-slate-700">
                {getLocalizedText(lawyer.bio, locale)}
              </p>
            </div>

            {qualifications.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="text-lg font-semibold text-slate-900">
                  {dict.lawyers.qualifications}
                </h2>
                <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm text-slate-700">
                  {qualifications.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
