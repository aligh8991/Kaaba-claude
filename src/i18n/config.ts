import { ar } from './locales/ar';
import { en } from './locales/en';
import type { Messages } from './locales/en';

export type Locale = 'en' | 'ar';
export type Direction = 'ltr' | 'rtl';

export interface LocaleInfo {
  code: Locale;
  /** Name shown in the language picker, written in that language. */
  nativeName: string;
  dir: Direction;
}

// To add a language: add a locale file, register it here, and add it to this list.
export const LOCALES: readonly LocaleInfo[] = [
  { code: 'en', nativeName: 'English', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', dir: 'rtl' },
];

export const MESSAGES: Record<Locale, Messages> = { en, ar };
export const DEFAULT_LOCALE: Locale = 'en';

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((l) => l.code === value);
}

export function localeInfo(code: Locale): LocaleInfo {
  return LOCALES.find((l) => l.code === code) ?? LOCALES[0];
}

export function detectLocale(): Locale {
  const preferred = typeof navigator !== 'undefined' ? navigator.language : '';
  return preferred.toLowerCase().startsWith('ar') ? 'ar' : DEFAULT_LOCALE;
}
