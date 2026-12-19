import { DEFAULT_APPEARANCE, parseAppearance, type Appearance } from '../game/character/appearance';
import { isLocale, type Locale } from '../i18n/config';

const KEY = 'kaaba.settings.v1';

export interface Settings {
  locale: Locale | null; // null = not chosen yet, detect from the device
  appearance: Appearance | null; // null = character not created yet
}

const EMPTY: Settings = { locale: null, appearance: null };

/** Settings are stored apart from learning progress, so switching language never erases progress. */
export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const { locale, appearance } = parsed as Record<string, unknown>;
      return { locale: isLocale(locale) ? locale : null, appearance: parseAppearance(appearance) };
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

/** The player's saved character, or the default one. */
export function loadAppearance(): Appearance {
  return loadSettings().appearance ?? DEFAULT_APPEARANCE;
}

export function saveAppearance(appearance: Appearance): void {
  saveSettings({ ...loadSettings(), appearance });
}
