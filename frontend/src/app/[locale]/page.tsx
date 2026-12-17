import { isValidLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { HomeView } from '@/components/features/public/HomeView';

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'ar';
  const dict = getDictionary(locale);

  return <HomeView locale={locale} dict={dict} />;
}
