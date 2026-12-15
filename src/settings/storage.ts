import { isLocale, type Locale } from '../i18n/config';

const KEY = 'kaaba.settings.v1';

export interface Settings {
  locale: Locale | null; // null = not chosen yet, detect from the device
}

const EMPTY: Settings = { locale: null };

/** Settings are stored apart from learning progress, so switching language never erases progress. */
export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'locale' in parsed) {
      const locale = (parsed as { locale: unknown }).locale;
      return { locale: isLocale(locale) ? locale : null };
    }
  } catch {
    // Storage can be blocked or corrupted; fall back to defaults.
  }
  return EMPTY;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Ignore: the app still works without saved settings.
  }
}
