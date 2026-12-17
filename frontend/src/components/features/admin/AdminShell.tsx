'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { AuthGuard } from '@/components/auth/AuthGuard';

interface AdminShellProps {
  locale: Locale;
  dict: Dictionary;
  children: ReactNode;
}

export function AdminShell({ locale, dict, children }: AdminShellProps) {
  const pathname = usePathname() || `/${locale}/admin`;

  const navItems = [
    { href: `/${locale}/admin`, label: dict.admin.nav.overview, exact: true },
    { href: `/${locale}/admin/services`, label: dict.admin.nav.services, exact: false },
    { href: `/${locale}/admin/lawyers`, label: dict.admin.nav.lawyers, exact: false },
    { href: `/${locale}/admin/courses`, label: dict.admin.nav.courses, exact: false },
    { href: `/${locale}/admin/lessons`, label: dict.admin.nav.lessons, exact: false },
    { href: `/${locale}/admin/students`, label: dict.admin.nav.students, exact: false },
    { href: `/${locale}/admin/enrollments`, label: dict.admin.nav.enrollments, exact: false },
    {
      href: `/${locale}/admin/consultations`,
      label: dict.admin.nav.consultations,
      exact: false,
    },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <AuthGuard locale={locale} dict={dict} requiredRole="admin">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <h2 className="px-3 pb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                {dict.admin.title}
              </h2>
              <nav className="flex flex-wrap gap-1.5 lg:flex-col">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive(item.href, item.exact)
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </aside>

          {/* Main Admin Content */}
          <div className="min-w-0 lg:col-span-9">{children}</div>
        </div>
      </div>
    </AuthGuard>
  );
}
