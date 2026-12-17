import { isValidLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { AdminShell } from '@/components/features/admin/AdminShell';
import { AdminLessonsView } from '@/components/features/admin/AdminLessonsView';

export default async function AdminLessonsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'ar';
  const dict = getDictionary(locale);

  return (
    <AdminShell locale={locale} dict={dict}>
      <AdminLessonsView locale={locale} dict={dict} />
    </AdminShell>
  );
}
