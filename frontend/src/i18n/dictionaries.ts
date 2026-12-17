import type { Locale } from './config';
import ar from './ar.json';
import en from './en.json';

export type Dictionary = typeof en;

const dictionaries: Record<Locale, Dictionary> = {
  ar,
  en,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.ar;
}
