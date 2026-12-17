import { isValidLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { AdminShell } from '@/components/features/admin/AdminShell';
import { AdminConsultationsView } from '@/components/features/admin/AdminConsultationsView';

export default async function AdminConsultationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'ar';
  const dict = getDictionary(locale);

  return (
    <AdminShell locale={locale} dict={dict}>
      <AdminConsultationsView dict={dict} />
    </AdminShell>
  );
}
