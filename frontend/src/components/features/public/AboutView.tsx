import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';

interface AboutViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function AboutView({ locale, dict }: AboutViewProps) {
  return (
    <div>
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
            {dict.about.badge}
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
            {dict.about.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
            {dict.about.subtitle}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">{dict.about.missionTitle}</h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {dict.about.missionText}
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">{dict.about.visionTitle}</h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {dict.about.visionText}
            </p>
          </article>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">{dict.about.valuesTitle}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {dict.about.values.map((value, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                  {idx + 1}
                </span>
                <span>{value}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/${locale}/consultation`}
            className="rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
          >
            {dict.about.ctaConsultation}
          </Link>
          <Link
            href={`/${locale}/courses`}
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {dict.about.ctaCourses}
          </Link>
        </div>
      </div>
    </div>
  );
}
