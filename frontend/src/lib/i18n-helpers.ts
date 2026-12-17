import type { Locale } from '@/i18n/config';
import type { BilingualText } from '@/types/public';

/**
 * Returns the localized string for the active locale, falling back to the
 * other language if the active locale's translation is temporarily empty.
 */
export function getLocalizedText(
  text: BilingualText | undefined | null,
  locale: Locale,
  fallback = '',
): string {
  if (!text) return fallback;
  const primary = text[locale]?.trim();
  if (primary) return primary;
  const secondaryLocale: Locale = locale === 'ar' ? 'en' : 'ar';
  const secondary = text[secondaryLocale]?.trim();
  return secondary || fallback;
}

export function getLocalizedList(
  list: { ar?: string[]; en?: string[] } | undefined | null,
  locale: Locale,
): string[] {
  if (!list) return [];
  const primary = list[locale];
  if (primary && primary.length > 0) return primary;
  const secondaryLocale: Locale = locale === 'ar' ? 'en' : 'ar';
  return list[secondaryLocale] ?? [];
}
