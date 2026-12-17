import { isValidLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { StudentDashboardView } from '@/components/features/student/StudentDashboardView';

export default async function StudentPortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'ar';
  const dict = getDictionary(locale);

  return (
    <AuthGuard locale={locale} dict={dict} requiredRole="student">
      <StudentDashboardView locale={locale} dict={dict} />
    </AuthGuard>
  );
}
