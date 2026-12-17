import { isValidLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { ConsultationBookingView } from '@/components/features/public/ConsultationBookingView';

export default async function ConsultationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'ar';
  const dict = getDictionary(locale);

  return <ConsultationBookingView dict={dict} />;
}
