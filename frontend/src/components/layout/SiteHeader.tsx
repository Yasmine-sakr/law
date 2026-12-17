'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { useAuth } from '@/components/auth/AuthProvider';
import { LanguageSwitcher } from './LanguageSwitcher';

interface SiteHeaderProps {
  locale: Locale;
  dict: Dictionary;
}

export function SiteHeader({ locale, dict }: SiteHeaderProps) {
  const pathname = usePathname() || `/${locale}`;
  const router = useRouter();
  const { user, status, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = [
    { href: `/${locale}`, label: dict.nav.home, exact: true },
    { href: `/${locale}/about`, label: dict.nav.about, exact: false },
    { href: `/${locale}/services`, label: dict.nav.services, exact: false },
    { href: `/${locale}/lawyers`, label: dict.nav.lawyers, exact: false },
    { href: `/${locale}/courses`, label: dict.nav.courses, exact: false },
    { href: `/${locale}/contact`, label: dict.nav.contact, exact: false },
    { href: `/${locale}/consultation`, label: dict.nav.consultation, exact: false },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setMobileOpen(false);
      router.push(`/${locale}/login`);
    } finally {
      setLoggingOut(false);
    }
  };

  const isApprovedStudent =
    status === 'authenticated' &&
    user?.role === 'student' &&
    user.approvalStatus === 'approved' &&
    user.isActive;

  const isAdmin = status === 'authenticated' && user?.role === 'admin' && user.isActive;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2.5 text-start font-bold text-slate-900 transition hover:text-amber-700"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-amber-400">
            LF
          </span>
          <span className="text-sm sm:text-base leading-tight">{dict.brand}</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-md px-2.5 py-2 text-sm font-medium transition ${
                isActive(item.href, item.exact)
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/* Desktop Auth Controls */}
          <div className="hidden items-center gap-2 md:flex">
            {status === 'unauthenticated' && (
              <>
                <Link
                  href={`/${locale}/login`}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  {dict.nav.login}
                </Link>
                <Link
                  href={`/${locale}/register`}
                  className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-amber-700"
                >
                  {dict.nav.register}
                </Link>
              </>
            )}

            {isApprovedStudent && (
              <Link
                href={`/${locale}/student`}
                className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-amber-700"
              >
                {dict.nav.studentDashboard}
              </Link>
            )}

            {isAdmin && (
              <Link
                href={`/${locale}/admin`}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                {dict.nav.adminDashboard}
              </Link>
            )}

            {status === 'authenticated' && (
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                {loggingOut ? dict.nav.loggingOut : dict.nav.logout}
              </button>
            )}
          </div>

          <LanguageSwitcher currentLocale={locale} label={dict.nav.switchLang} />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={dict.nav.menu}
            className="inline-flex items-center rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            {dict.nav.menu}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive(item.href, item.exact)
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              {status === 'unauthenticated' && (
                <>
                  <Link
                    href={`/${locale}/login`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700"
                  >
                    {dict.nav.login}
                  </Link>
                  <Link
                    href={`/${locale}/register`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white"
                  >
                    {dict.nav.register}
                  </Link>
                </>
              )}
              {isApprovedStudent && (
                <Link
                  href={`/${locale}/student`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white"
                >
                  {dict.nav.studentDashboard}
                </Link>
              )}
              {isAdmin && (
                <Link
                  href={`/${locale}/admin`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white"
                >
                  {dict.nav.adminDashboard}
                </Link>
              )}
              {status === 'authenticated' && (
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700"
                >
                  {loggingOut ? dict.nav.loggingOut : dict.nav.logout}
                </button>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
