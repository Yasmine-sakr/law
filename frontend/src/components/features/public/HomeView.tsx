'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { fetchPublicHome } from '@/lib/public-api';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';
import { EmptyState, ErrorState, LoadingGrid } from '@/components/ui/StateBlocks';
import { ServiceCard } from './ServiceCard';
import { LawyerCard } from './LawyerCard';
import { CourseCard } from './CourseCard';

interface HomeViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function HomeView({ locale, dict }: HomeViewProps) {
  const fetcher = useCallback(() => fetchPublicHome(), []);
  const { data, loading, error, refetch } = useAsyncQuery(fetcher);
  const errorMessage = error
    ? error instanceof Error
      ? error.message
      : dict.common.errorFallback
    : null;

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
            {dict.home.badge}
          </span>
          <h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
            {dict.home.heroTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {dict.home.heroSubtitle}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/${locale}/courses`}
              className="rounded-lg bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              {dict.home.ctaCourses}
            </Link>
            <Link
              href={`/${locale}/services`}
              className="rounded-lg border border-slate-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              {dict.home.ctaServices}
            </Link>
          </div>
        </div>
      </section>

      {/* Firm Introduction */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900">{dict.home.aboutTitle}</h2>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
            {dict.home.aboutText}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-14 sm:px-6">
        {errorMessage && (
          <ErrorState
            title={dict.common.errorTitle}
            message={errorMessage}
            retryLabel={dict.common.retry}
            onRetry={refetch}
          />
        )}

        {/* Featured Services */}
        <section>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-slate-900">
              {dict.home.featuredServicesTitle}
            </h2>
            <Link
              href={`/${locale}/services`}
              className="text-sm font-medium text-amber-700 hover:text-amber-800"
            >
              {dict.common.viewAll} <DirectionalArrow />
            </Link>
          </div>
          {loading ? (
            <LoadingGrid />
          ) : data && data.services.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.services.map((service) => (
                <ServiceCard
                  key={service._id}
                  service={service}
                  locale={locale}
                  viewDetailsLabel={dict.common.viewDetails}
                />
              ))}
            </div>
          ) : (
            !errorMessage && <EmptyState message={dict.home.featuredServicesEmpty} />
          )}
        </section>

        {/* Featured Lawyers */}
        <section>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-slate-900">
              {dict.home.featuredLawyersTitle}
            </h2>
            <Link
              href={`/${locale}/lawyers`}
              className="text-sm font-medium text-amber-700 hover:text-amber-800"
            >
              {dict.common.viewAll} <DirectionalArrow />
            </Link>
          </div>
          {loading ? (
            <LoadingGrid />
          ) : data && data.lawyers.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.lawyers.map((lawyer) => (
                <LawyerCard
                  key={lawyer._id}
                  lawyer={lawyer}
                  locale={locale}
                  viewDetailsLabel={dict.common.viewDetails}
                  experienceTemplate={dict.lawyers.experienceYears}
                />
              ))}
            </div>
          ) : (
            !errorMessage && <EmptyState message={dict.home.featuredLawyersEmpty} />
          )}
        </section>

        {/* Featured Courses */}
        <section>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-slate-900">
              {dict.home.featuredCoursesTitle}
            </h2>
            <Link
              href={`/${locale}/courses`}
              className="text-sm font-medium text-amber-700 hover:text-amber-800"
            >
              {dict.common.viewAll} <DirectionalArrow />
            </Link>
          </div>
          {loading ? (
            <LoadingGrid />
          ) : data && data.courses.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.courses.map((course) => (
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
          ) : (
            !errorMessage && <EmptyState message={dict.home.featuredCoursesEmpty} />
          )}
        </section>

        {/* Contact CTA Banner */}
        <section className="rounded-2xl bg-slate-900 p-8 text-white sm:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h2 className="text-xl font-bold sm:text-2xl">{dict.home.contactBannerTitle}</h2>
              <p className="mt-2 text-sm text-slate-300">{dict.home.contactBannerText}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="https://wa.me/201000000000"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
              >
                {dict.home.whatsappLabel}
              </a>
              <a
                href={`mailto:${dict.footer.emailPlaceholder}`}
                className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                {dict.home.emailLabel}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
