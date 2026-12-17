import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { DirectionalArrow } from '@/components/ui/DirectionalArrow';

interface ContactViewProps {
  locale: Locale;
  dict: Dictionary;
}

export function ContactView({ locale, dict }: ContactViewProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <h1 className="text-3xl font-bold text-slate-900">{dict.contact.title}</h1>
        <p className="mt-2 max-w-2xl text-base text-slate-600">{dict.contact.subtitle}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">{dict.contact.officeTitle}</h2>

          <dl className="mt-6 space-y-5 text-sm">
            <div>
              <dt className="font-semibold text-slate-900">{dict.contact.addressLabel}</dt>
              <dd className="mt-1 text-slate-600">{dict.contact.addressValue}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">{dict.contact.emailLabel}</dt>
              <dd className="mt-1 text-slate-600">{dict.footer.emailPlaceholder}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">{dict.contact.phoneLabel}</dt>
              <dd className="mt-1 text-slate-600" dir="ltr">
                <span className="inline-block text-start">{dict.footer.phonePlaceholder}</span>
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">{dict.contact.hoursLabel}</dt>
              <dd className="mt-1 text-slate-600">{dict.contact.hoursValue}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-100 pt-6">
            <a
              href="https://wa.me/201000000000"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              {dict.contact.whatsappCta}
            </a>
            <a
              href={`mailto:${dict.footer.emailPlaceholder}`}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {dict.contact.emailCta}
            </a>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">{dict.contact.bookingBoxTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {dict.contact.bookingBoxText}
            </p>
          </div>
          <div className="mt-8">
            <Link
              href={`/${locale}/consultation`}
              className="inline-flex rounded-lg bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              {dict.contact.bookingBoxCta} <DirectionalArrow />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
