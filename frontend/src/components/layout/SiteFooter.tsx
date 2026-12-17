import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';

interface SiteFooterProps {
  locale: Locale;
  dict: Dictionary;
}

export function SiteFooter({ locale, dict }: SiteFooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <h3 className="text-base font-semibold text-white">{dict.brand}</h3>
          <p className="mt-2 text-sm text-slate-400">{dict.home.aboutText}</p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            {dict.footer.quickLinks}
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href={`/${locale}`} className="hover:text-white">
                {dict.nav.home}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/about`} className="hover:text-white">
                {dict.nav.about}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/services`} className="hover:text-white">
                {dict.nav.services}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/lawyers`} className="hover:text-white">
                {dict.nav.lawyers}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/courses`} className="hover:text-white">
                {dict.nav.courses}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/contact`} className="hover:text-white">
                {dict.nav.contact}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/consultation`} className="hover:text-white">
                {dict.nav.consultation}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            {dict.footer.contactTitle}
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li>{dict.footer.emailPlaceholder}</li>
            <li dir="ltr" className="text-start">
              {dict.footer.phonePlaceholder}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-4 text-center text-xs text-slate-400">
        {dict.footer.disclaimer}
      </div>
    </footer>
  );
}
