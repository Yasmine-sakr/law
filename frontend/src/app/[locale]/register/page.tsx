import { isValidLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { RegisterView } from '@/components/auth/RegisterView';

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'ar';
  const dict = getDictionary(locale);

  return <RegisterView locale={locale} dict={dict} />;
}
