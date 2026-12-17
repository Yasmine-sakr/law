import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import '../globals.css';
import { getDirection, isValidLocale, locales, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export const metadata: Metadata = {
  title: 'Law Firm & Legal Courses Platform (Prototype)',
  description: 'Initial functional prototype for Law Firm Website & Legal Courses Platform',
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;

  if (!isValidLocale(rawLocale)) {
    notFound();
  }

  const locale: Locale = rawLocale;
  const dir = getDirection(locale);
  const dict = getDictionary(locale);

  return (
    <html lang={locale} dir={dir}>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <Suspense fallback={<div className="h-16 border-b border-slate-200 bg-white" />}>
            <SiteHeader locale={locale} dict={dict} />
          </Suspense>
          <main className="flex-1">
            <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12" />}>
              {children}
            </Suspense>
          </main>
          <SiteFooter locale={locale} dict={dict} />
        </AuthProvider>
      </body>
    </html>
  );
}
